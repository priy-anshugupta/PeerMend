import { hosted, aiDetail } from './environment'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  Check,
  FileJson,
  Globe,
  History,
  Pin,
  ScanSearch,
  Trash2,
  X,
} from 'lucide-react'
import { duration, stateText } from './presentation'
import { variants, type Run, type Mode } from './core'
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogInner">
        <div className="bar">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="modalBody">{children}</div>
      </div>
    </dialog>
  )
}
export function Settings({ mode, save }: { mode: Mode; save: (mode: Mode) => void }) {
  const [current, setMode] = useState(mode)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save(current)
      }}
    >
      <p>Choose how PeerMend runs tests and answers questions.</p>
      {(['scripted', 'live'] as const).map((t) => (
        <button
          type="button"
          className={'option ' + (current === t ? 'chosen' : '')}
          key={t}
          onClick={() => setMode(t)}
        >
          <div>
            <b>
              {t === 'live'
                ? hosted
                  ? 'Cloudflare Workers AI'
                  : 'Local AI · Qwen 3'
                : 'Local checks · Guided help'}
            </b>
            <p>
              {t === 'live'
                ? aiDetail
                : 'Free local mode. Run checks and use built-in guidance on your device. No paid API calls.'}
            </p>
          </div>
          {current === t && <Check />}
        </button>
      ))}
      <p className="fine">
        This choice lasts for this session. No API key or cloud account needed.
      </p>
      <button className="primary wide">Save settings</button>
    </form>
  )
}
export function Badge({ run }: { run: Run }) {
  const text = stateText(run)
  return (
    <span className={'badge ' + text}>
      {text === 'Passed' ? <Check /> : text === 'Failed' ? <X /> : null}
      {text}
    </span>
  )
}
export function Runs({
  runs,
  open,
  pinned,
  pin,
  clear,
  home,
}: {
  runs: Run[]
  open: (r: Run) => void
  pinned?: string
  pin: (id?: string) => void
  clear: () => void
  home: () => void
}) {
  return (
    <>
      <div className="pageHeading">
        <div>
          <h1>Run history</h1>
          <p>Saved in this browser for seven days. Up to 20 runs.</p>
        </div>
        {runs.length > 0 && (
          <button className="secondary" onClick={clear}>
            <Trash2 />
            Clear history
          </button>
        )}
      </div>
      <section className="card list">
        {runs.length ? (
          runs.map((r) => (
            <div className="row" key={r.id}>
              <button className="runRow" onClick={() => open(r)}>
                <Badge run={r} />
                <div>
                  <strong>{variants[r.variant]}</strong>
                  <p>
                    {r.verdict} · {r.mode}
                  </p>
                </div>
                <span>{new Date(r.at).toLocaleString()}</span>
                <span>{duration(r.duration)}</span>
              </button>
              {r.verdict === 'Passed' && (
                <button className="textBtn" onClick={() => pin(r.id === pinned ? undefined : r.id)}>
                  <Pin />
                  {pinned === r.id ? 'Unpin' : 'Pin baseline'}
                </button>
              )}
              <button className="icon" onClick={() => open(r)} aria-label="View run">
                <ArrowRight />
              </button>
            </div>
          ))
        ) : (
          <div className="empty">
            <History />
            <h2>No saved runs yet</h2>
            <p>Run the delivery test to start tracking the handoff.</p>
            <button className="primary" onClick={home}>
              Open workbench
            </button>
          </div>
        )}
      </section>
    </>
  )
}
export function publicURL(text: string) {
  const url = new URL(text.trim())
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.hash ||
    url.search ||
    !url.hostname.includes('.') ||
    /^(localhost|127\.|10\.|0\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|\[)|\.(local|internal|localhost|home|lan)\.?$/.test(
      url.hostname,
    )
  )
    throw Error('Use a public HTTPS network URL without credentials, query or fragment.')
  return url
}
export async function publicFile(u: URL) {
  const res = await fetch(u, {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  if (!res.ok || !res.body)
    throw Error('The public file was not readable. Check the URL and its CORS policy.')
  const stream = res.body.getReader()
  const decoder = new TextDecoder()
  let data = '',
    size = 0
  while (true) {
    const { done, value } = await stream.read()
    if (done) break
    if ((size += value.length) > 524288) {
      await stream.cancel()
      throw Error('File is larger than 512 KB.')
    }
    data += decoder.decode(value, { stream: true })
  }
  return JSON.parse(data + decoder.decode())
}
async function inspectNetwork(url: URL) {
  const get = publicFile
  const name = decodeURIComponent(url.pathname.split('/').pop()!)
  const manifest = await get(new URL('agent-manifest.json', url))
  if (!Array.isArray(manifest.networks)) throw Error('No network list in the manifest.')
  const entry = manifest.networks.find((n: any) => n?.name === name)
  if (!entry?.hocon || typeof entry.hocon !== 'string' || !entry.front_man)
    throw Error('Missing network or required manifest fields for ' + name)
  const document = publicURL(new URL(entry.hocon, url).href)
  if (document.origin !== url.origin)
    throw Error('The definition is on another origin. Inspection stopped before contacting it.')
  const net = await get(document)
  if (!Array.isArray(net?.tools) || !net.tools.some((x: any) => x?.name === entry.front_man))
    throw Error('The front agent was not found in the network.')
  return {
    network: name,
    frontAgent: entry.front_man,
    tools: net.tools.length,
    origin: url.origin,
    caller: location.origin,
    coverage: 'Public files only. No action was executed.',
  }
}
export function Inspector({ initial = '' }: { initial?: string }) {
  const [target, edit] = useState(initial),
    [pending, confirm] = useState<URL>(),
    [error, fail] = useState(''),
    [loading, wait] = useState(false),
    [result, set] = useState<Awaited<ReturnType<typeof inspectNetwork>>>()
  return (
    <>
      <div className="pageHeading">
        <div>
          <h1>Network inspector</h1>
          <p>Read published configuration without executing a peer agent.</p>
        </div>
      </div>
      <div className="inspection">
        <section className="card inspector">
          <div className="bar">
            <ScanSearch />
            <h2>Inspect public files</h2>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              fail('')
              set(undefined)
              try {
                const url = publicURL(target)
                if (url.pathname.endsWith('/'))
                  throw Error('Include the exact network name at the end of the URL.')
                confirm(url)
              } catch (err) {
                fail((err as Error).message)
              }
            }}
          >
            <label>
              Network URL
              <input
                type="url"
                className="field"
                placeholder="Enter the full HTTPS network URL"
                value={target}
                onChange={(e) => {
                  edit(e.target.value)
                  fail('')
                  set(undefined)
                }}
                disabled={loading}
                required
              />
            </label>
            <p>
              Use the full network address, including its name. The host must allow reads from{' '}
              <code>{location.origin}</code>.
            </p>
            <button className="primary" disabled={loading}>
              <Globe />
              {loading ? 'Inspecting…' : 'Inspect network'}
            </button>
            {error && (
              <p className="errorText" role="alert">
                {error}
              </p>
            )}
          </form>
        </section>
        <section className="card inspectDetails" aria-live="polite">
          <div className="bar">
            <FileJson />
            <h2>{result ? 'Public files loaded' : 'What gets checked'}</h2>
          </div>
          <dl>
            <div>
              <dt>Manifest</dt>
              <dd>
                {result ? result.origin : 'Read agent-manifest.json from the network directory.'}
              </dd>
            </div>
            <div>
              <dt>Network</dt>
              <dd>
                {result
                  ? String(result.network)
                  : 'Match the last part of the URL to a published network name.'}
              </dd>
            </div>
            <div>
              <dt>Front agent</dt>
              <dd>
                {result
                  ? String(result.frontAgent)
                  : 'Confirm the entry agent exists in the network definition.'}
              </dd>
            </div>
          </dl>
          {result && (
            <details>
              <summary>View inspection JSON</summary>
              <pre>{JSON.stringify(result, null, 2)}</pre>
            </details>
          )}
        </section>
      </div>
      {pending && (
        <Modal title="Allow public file inspection?" close={() => confirm(undefined)}>
          <p>
            Read the manifest and network JSON from <b>{pending.origin}</b> with no credentials or
            redirects. The site will see your browser request.
          </p>
          <div className="actions">
            <button className="secondary" onClick={() => confirm(undefined)}>
              Decline
            </button>
            <button
              className="primary"
              onClick={async () => {
                confirm(undefined)
                wait(true)
                try {
                  set(await inspectNetwork(pending))
                } catch (e) {
                  fail(
                    e instanceof TypeError
                      ? 'The browser could not read the public files. Check the URL and hosting headers.'
                      : (e as Error).message,
                  )
                } finally {
                  wait(false)
                }
              }}
            >
              Allow inspection
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
export function Guide() {
  return (
    <div className="guide">
      <h3>1. Reproduce the failure</h3>
      <p>
        The opening trace is an example. Run the original link to see PizzaHub ask QuickDelivery for
        an unpublished network.
      </p>
      <h3>2. Review the repair</h3>
      <p>
        Compare the link change and try it in the sandbox. On an example trace the app reruns the
        original binding first. Only the isolated caller changes.
      </p>
      <h3>3. Verify the receipt</h3>
      <p>
        Check the price in the Receipt tab. Use the arrow beside Run test to try the wrong amount.
        Even a successful tool call must return ₹49.00.
      </p>
      <h3>4. Keep a baseline</h3>
      <p>
        Pin a pass in Run history. Compare future tests and export the contract or run evidence.
        Historical runs never execute on open.
      </p>
      <a href="/agent-manifest.json" target="_blank" rel="noreferrer">
        <FileJson />
        View agent manifest
      </a>
    </div>
  )
}
