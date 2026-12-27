import { publicURL, publicFile } from './Tools'
export type Integration = { name: string; caller: string; peer: string; slot: string }
export type ProbeStep = { label: string; detail: string; status: 'ok' | 'error' | 'info'; ms: number }
export type Change = { slot: string; before: string; after: string; path: string; fingerprint: string }
export type Report = {
  id: string
  at: number
  project: Integration
  steps: ProbeStep[]
  verdict: string
  summary: string
  ok: boolean
  change?: Change
  preview?: boolean
}
export function endpoint(value: string) {
  const u = publicURL(value)
  if (u.pathname.endsWith('/') || !networkName(u.href))
    throw Error('End each URL with a published network name.')
  return u
}
export function networkName(raw: string) {
  try {
    return decodeURIComponent(new URL(raw).pathname.split('/').at(-1) ?? '').slice(0, 128)
  } catch {
    return ''
  }
}
export function validate(project: Integration) {
  const a = endpoint(project.caller),
    b = endpoint(project.peer)
  if (a.href === b.href) throw Error('Choose two distinct network URLs.')
  if (project.slot && !/^[a-zA-Z][\w.-]{0,79}$/.test(project.slot))
    throw Error('Use a simple link name without spaces.')
  return {
    caller: a.href,
    peer: b.href,
    slot: project.slot,
    name: project.name || networkName(a.href) + ' → ' + networkName(b.href),
  }
}
export const makePatch = (change: Change) => [
  { op: 'test', path: change.path, value: change.before },
  { op: 'replace', path: change.path, value: change.after },
]
const encode = (s: string) => s.replaceAll('~', '~0').replaceAll('/', '~1')
export async function testPair(
  project: Integration,
  approved?: Change,
  onStep?: (s: ProbeStep[]) => void,
  load = publicFile,
): Promise<Report> {
  const p = validate(project)
  const start = {
    id: crypto.randomUUID(),
    at: Date.now(),
    project: p,
    steps: [] as ProbeStep[],
    preview: !!approved,
  }
  let clock = performance.now(),
    step = 'Read caller manifest'
  const emit = (detail: string, status: ProbeStep['status'] = 'ok') => {
    start.steps.push({ label: step, status, detail, ms: Math.round(performance.now() - clock) })
    clock = performance.now()
    onStep?.([...start.steps])
  }
  const stop = (verdict: string, summary: string, change?: Change): Report => {
    emit(summary, 'error')
    return { ...start, verdict, summary, change, ok: false }
  }
  async function read(address: string, role: string) {
    step = 'Read ' + role + ' manifest'
    const u = endpoint(address)
    const name = networkName(address)
    const manifest = await load(new URL('agent-manifest.json', u))
    const entries = manifest?.networks
    if (!Array.isArray(entries)) throw Error('The manifest has no network list.')
    const matching = entries.filter((n) => n?.name === name)
    if (matching.length !== 1)
      throw Error('Expected one published network called ' + name + '. Found ' + matching.length + '.')
    const entry = matching[0]
    if (typeof entry.hocon !== 'string' || typeof entry.front_man !== 'string')
      throw Error('The network is missing a file location or front agent.')
    emit(name)
    step = 'Check ' + role + ' graph'
    const artifact = publicURL(new URL(entry.hocon, u).href)
    if (artifact.origin !== u.origin)
      throw Error('A new origin would be required. Stopped before contact.')
    const graph = await load(artifact)
    if (!Array.isArray(graph?.tools) || !graph.tools.some((a: any) => a?.name === entry.front_man))
      throw Error('The declared front agent is absent from its graph.')
    emit('Front agent · ' + entry.front_man.slice(0, 100))
    return { name, graph, manifest }
  }
  try {
    const caller = await read(p.caller, 'caller')
    const peer = await read(p.peer, 'peer')
    step = 'Check caller policy'
    const origin = new URL(p.peer).origin
    const policy = caller.manifest.peer_policy
    if (Array.isArray(policy?.deny_origins) && policy.deny_origins.includes(origin))
      return stop(
        'Policy conflict',
        'Caller policy denies this origin. Ask the owner to check the policy.',
      )
    const refs = caller.graph.tools
      .flatMap((a: any) => (Array.isArray(a?.tools) ? a.tools : []))
      .filter((v: unknown) => typeof v === 'string')
    const isDirect = refs.includes(p.peer) && !p.slot
    const permitted =
      new URL(p.caller).origin === origin ||
      policy?.mode === 'open' ||
      (Array.isArray(caller.manifest.allowed_peers) && caller.manifest.allowed_peers.includes(origin))
    if (isDirect && !permitted)
      return stop(
        'Policy conflict',
        'The direct reference is outside the declared caller policy. Check the allowed origins.',
      )
    emit(permitted ? 'Declared peer origin' : 'Check publisher binding', permitted ? 'ok' : 'info')
    step = 'Resolve handoff'
    if (isDirect) {
      if (approved)
        return stop(
          'Configuration changed',
          'A direct reference replaced the original binding. Inspect again.',
        )
      emit('Direct network reference')
    } else {
      const links = await load(new URL('links.json', p.caller))
      const bindings = Object.hasOwn(links?.networks ?? {}, caller.name)
        ? links.networks[caller.name]
        : null
      const slots = Object.keys(bindings ?? {}).filter((k) => refs.includes(k))
      const exact = slots.filter((k) => bindings[k] === p.peer)
      const slot = p.slot || (exact.length === 1 ? exact[0] : slots.length === 1 ? slots[0] : '')
      if (!slot || !slots.includes(slot))
        return stop(
          'Link unresolved',
          slots.length
            ? 'Enter a caller link name. Available slots: ' + slots.slice(0, 6).join(', ')
            : 'No matching direct URL or named link was found in the caller graph and links.json.',
        )
      const current = bindings[slot]
      if (typeof current !== 'string' || !current) throw Error('The published link is not a URL.')
      const old = endpoint(current)
      const path = '/networks/' + encode(caller.name) + '/' + encode(slot)
      const fingerprint = Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            'SHA-256',
            new TextEncoder().encode(JSON.stringify({ links, caller, peer })),
          ),
        ),
      )
        .map((x) => x.toString(16).padStart(2, '0'))
        .join('')
      if (
        approved &&
        (approved.before !== current ||
          approved.path !== path ||
          approved.fingerprint !== fingerprint ||
          approved.after !== p.peer)
      )
        return stop(
          'Configuration changed',
          'The source files changed. Run a fresh check before reviewing a patch.',
        )
      if (old.href !== p.peer) {
        if (old.origin !== origin)
          return stop(
            'Origin mismatch',
            'The caller links to a different origin. Cross-origin rewrites require an owner review outside PeerMend.',
          )
        if (['__proto__', 'prototype', 'constructor'].some((x) => x === slot || x === caller.name))
          return stop('Unsupported binding', 'Review this link manually.')
        if (!approved)
          return stop(
            'Link mismatch',
            slot +
              ' points to ' +
              networkName(current) +
              ' instead of ' +
              peer.name +
              '. Confirm the intended replacement before testing a local change.',
            { slot, path, before: current, after: p.peer, fingerprint },
          )
        const copy = structuredClone(links)
        copy.networks[caller.name][slot] = approved.after
        if (copy.networks[caller.name][slot] !== p.peer) throw Error('Preview failed.')
      }
      emit(slot + ' → ' + peer.name)
    }
    return {
      ...start,
      verdict: approved ? 'Preview matched' : 'Link matched',
      summary: approved
        ? 'The reviewed change resolves to the expected peer in a local copy. Live files are unchanged.'
        : 'The published caller references the expected peer. Both network definitions contain their front agents.',
      ok: true,
      change: approved,
    }
  } catch (e) {
    const unreadable = e instanceof TypeError || e instanceof DOMException
    return stop(
      unreadable ? 'Files unreadable' : 'Check stopped',
      unreadable
        ? 'The browser could not read the public file. Check the URL, hosting headers and network.'
        : e instanceof SyntaxError
          ? 'Invalid JSON in a published file.'
          : (e as Error).message.slice(0, 230),
    )
  }
}
