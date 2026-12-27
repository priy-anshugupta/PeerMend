import { Engine, ActionRegistry } from './runtime/index.js'

// This disposable frame runs the actual published graph. Its parent owns consent.
window.runProbe = async function ({ base, peer, requestURL }, emit) {
  const engine = new Engine({ originUrl: base })
  const facts = {
    allowed: false,
    loaded: false,
    called: false,
    reads: [],
    missing: false,
    completed: false,
  }
  engine.onConsent = async (info) => {
    if (info.kind !== 'network' || info.peerOrigin !== new URL(peer).host || facts.allowed)
      return 'decline'
    facts.allowed = true
    emit('access')
    return 'allow'
  }
  engine.trace.addEventListener('event', ({ detail: e }) => {
    if (e.kind === 'remote_fetch' && e.phase === 'end') {
      facts.missing = e.error?.includes('No published network named') || false
      facts.loaded = e.status === 'ok' && e.network === 'quote_v2'
      const manifestTiming = performance.getEntriesByName(
        new URL('agent-manifest.json', requestURL).href,
      )[0]
      if (manifestTiming) emit('manifest', performance.now() - manifestTiming.responseEnd)
      emit('resolve')
    }
  })
  engine.actions = new (class extends ActionRegistry {
    async execute(plan, confirm, id) {
      const item = plan[0]
      if (
        !facts.allowed ||
        plan.length !== 1 ||
        facts.called ||
        item.entry.name !== 'quote_fee' ||
        item.entry.effect !== 'read' ||
        item.entry.base + '/quote_v2' !== requestURL ||
        item.entry.network !== 'quote_v2' ||
        item.args.zone !== 'A'
      ) {
        facts.blocked = true
        throw Error('Outside the one-read contract')
      }
      facts.called = true
      const result = await super.execute(plan, confirm, id)
      for (const r of result ?? []) {
        const { zone, currency, feeMinor } = r.result ?? {}
        facts.reads.push({
          id: r.requestId,
          status: r.status,
          zone: zone === 'A' ? 'A' : '?',
          currency: currency === 'INR' ? 'INR' : '?',
          feeMinor: Number.isSafeInteger(feeMinor) ? feeMinor : null,
        })
      }
      emit('receipt')
      return result
    }
  })()
  try {
    await engine.loadTop()
    if (engine.top.network.getLink('delivery') !== requestURL) throw Error('Binding changed')
    emit('caller')
    for await (const ev of engine.streamTurn('Price zone A')) {
      if (ev.type === 'tool.completed' && ev.tool?.name === 'delivery') facts.completed = true
      if (ev.type === 'tool.failed') facts.toolFailed = true
    }
    if (facts.loaded)
      facts.available = engine.actions
        .catalog({ base: new URL('.', requestURL).href.replace(/\/$/, ''), network: 'quote_v2' })
        .some((a) => a.name === 'quote_fee')
  } catch {
    facts.error = true
  }
  return facts
}
