import { Lab } from './Lab'
import { hosted, aiLabel } from './environment'
import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { useMachine } from '@xstate/react'
import { get, set } from 'idb-keyval'
import {
  Activity,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Download,
  FlaskConical,
  History,
  Layers3,
  LoaderCircle,
  Pin,
  Play,
  ScanSearch,
  Settings2,
  Sun,
  Moon,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Assistant, Diff, Graph, Trace } from './Workbench'
import { Badge, Guide, Inspector, Modal, Runs, Settings } from './Tools'
import {
  contract,
  empty,
  execute,
  flow,
  initial,
  patch,
  variants,
  eligible,
  type Mode,
  type Run,
  type Variant,
} from './core'
import { download, stateText } from './presentation'
import './styles.css'
import './studio.css'
import './workspace.css'
import { Home } from './Home'
import './home.css'
import { Workspace } from './Workspace'
const pages = ['Workbench', 'Run history', 'Inspector']
const icons = [Layers3, History, ScanSearch]
type Panel = 'scenarios' | 'settings' | 'guide' | 'export' | 'contract' | 'clear' | 'graph' | null
const storage = 'peermend-v1'
const recent = (runs: Run[]) => runs.filter((r) => Date.now() - r.at < 7 * 86400000).slice(0, 20)
function Demo({
  peer,
  saved,
  baseline,
  temporary,
}: {
  peer: string
  saved: Run[]
  baseline?: string
  temporary: boolean
}) {
  const [snapshot, send] = useMachine(flow)
  const [dark, theme] = useState(() => document.documentElement.dataset.theme === 'dark')
  function changeTheme() {
    const name = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = name
    theme(!dark)
    try {
      localStorage.setItem('pm-theme', name)
    } catch {}
  }
  const busy = snapshot.matches('testing')
  const [page, go] = useState(0),
    [panel, open] = useState<Panel>(null),
    [menu, toggle] = useState(false)
  const [mode, setMode] = useState<Mode>('scripted')
  const [runs, history] = useState(saved),
    [pinned, pin] = useState(baseline),
    [ephemeral, retain] = useState(temporary)
  const [run, show] = useState<Run>(() => saved[0] ?? initial(peer))
  const [variant, select] = useState<Variant>('before'),
    [repair, mark] = useState(false)
  const [progress, stage] = useState('')
  const menuRef = useRef<HTMLDivElement>(null),
    controller = useRef<AbortController | null>(null)
  const original = runs.find((r) => r.id === run.parent)
  const pinnedRun = runs.find(
    (r) =>
      r.id === pinned &&
      run.id !== r.id &&
      run.at > r.at &&
      r.mode === run.mode &&
      r.peer === run.peer,
  )
  useEffect(() => {
    set(storage, { runs, pinned }).catch(() => retain(true))
  }, [runs, pinned])
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) toggle(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toggle(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  function request(v: Variant) {
    toggle(false)
    select(v)
    mark(false)
    send({ type: 'RUN' })
  }
  function close() {
    open(null)
    send({ type: 'CLOSE' })
  }
  function save(items: Run[]) {
    history((prev) => recent([...items].reverse().concat(prev)))
    show(items.at(-1)!)
  }
  function decline() {
    save([{ ...empty(variant, mode, peer), verdict: 'Declined' }])
    close()
  }
  const reproduce = repair && (!run.at || run.mode !== mode || run.peer !== peer)
  async function approve() {
    send({ type: 'APPROVE' })
    stage('Starting…')
    const pending: Run[] = []
    for (const v of (reproduce ? ['before', 'candidate'] : [variant]) as Variant[]) {
      const abort = new AbortController()
      controller.current = abort
      const row = empty(v, mode, peer)
      const before = repair && v === 'candidate' ? (pending[0] ?? run) : undefined
      const timeout = setTimeout(() => abort.abort('timeout'), mode === 'live' ? 150000 : 30000)
      const result = await Promise.race([
        execute(row, abort.signal, (s) => stage(variants[v] + ' · ' + s), before),
        new Promise<Run>((resolve) => {
          abort.signal.addEventListener(
            'abort',
            () =>
              resolve({
                ...empty(v, mode, peer),
                duration: Date.now() - row.at,
                verdict: abort.signal.reason === 'timeout' ? 'Unknown outcome' : 'Cancelled',
              }),
            { once: true },
          )
        }),
      ])
      clearTimeout(timeout)
      pending.push(result)
      if (abort.signal.aborted || (v === 'before' && !eligible(result))) break
    }
    controller.current = null
    save(pending)
    send({ type: 'DONE' })
  }
  const spec = contract(run.caller, run.peer)
  const graphProps = { busy, demo: run, onContract: () => open('contract') }
  const titles = {
    guide: 'Using PeerMend',
    settings: 'Model settings',
    contract: 'Delivery contract',
    export: 'Export evidence',
    scenarios: 'Scenario lab',
    clear: 'Clear local history?',
    graph: 'Agent handoff',
  }
  return (
    <>
      <header>
        <div className="shell head">
          <button className="wordmark" onClick={() => go(0)}>
            <img src="/symbol.svg" alt="" width="37" height="37" />
            PeerMend
          </button>
          <nav>
            {pages.map((label, i) => {
              const Icon = icons[i]
              return (
                <button
                  disabled={busy}
                  key={i}
                  className={page === i ? 'selected' : ''}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {label}
                </button>
              )
            })}
          </nav>
          <div className="tools">
            <a className="exitDemo" href="/#/dashboard">
              Exit playground
            </a>
            <button onClick={() => open('guide')}>
              <BookOpen />
              <span>Guide</span>
            </button>
            <span className="divider" />
            <button
              aria-label="Toggle color theme"
              title={dark ? 'Light theme' : 'Dark theme'}
              onClick={changeTheme}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              aria-label="Settings"
              title="Settings"
              disabled={busy}
              onClick={() => open('settings')}
            >
              <Settings2 />
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        {ephemeral && (
          <p role="alert">Storage unavailable. History will only last for this session.</p>
        )}
        {page === 0 ? (
          <>
            <div className="pageHeading">
              <div>
                <div className="title">
                  <h1>Delivery quote</h1>
                  <span aria-live="polite">
                    {busy ? (
                      <span className="badge">
                        <LoaderCircle className="spin" />
                        Running
                      </span>
                    ) : (
                      <Badge run={run} />
                    )}
                  </span>
                </div>
                <div className="subtitle">
                  <span>Playground · Zone A</span>
                  <i />
                  Expected ₹49.00
                  <i />
                  <span className="example">
                    {!run.at ? 'Example trace' : variants[run.variant] + ' · ' + run.mode}
                  </span>
                </div>
              </div>
              <div className="controls">
                <button className="secondary" disabled={busy} onClick={() => open('scenarios')}>
                  <FlaskConical />
                  Scenarios
                </button>
                <button className="secondary" disabled={busy} onClick={() => open('export')}>
                  <Download />
                  Export
                </button>
                {busy ? (
                  <button className="primary" onClick={() => controller.current?.abort()}>
                    <X />
                    Cancel
                  </button>
                ) : (
                  <div className="split" ref={menuRef}>
                    <button className="primary" onClick={() => request(run.variant)}>
                      <Play fill="currentColor" />
                      Run test
                    </button>
                    <button
                      aria-expanded={menu}
                      aria-label="Choose test"
                      className="primary"
                      onClick={() => toggle(!menu)}
                    >
                      <ChevronDown />
                    </button>
                    {menu && (
                      <div className="popover">
                        {(Object.keys(variants) as Variant[]).map((v) => (
                          <button key={v} onClick={() => request(v)}>
                            {variants[v]}
                            <ArrowRight />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            {pinnedRun && (
              <div className="notice">
                <Pin />
                Pinned baseline · Passed <ArrowRight />
                {run.verdict === 'Passed'
                  ? 'Still passing'
                  : stateText(run) === 'Failed'
                    ? 'Regression detected · ' + run.verdict
                    : run.verdict}
              </div>
            )}
            <div className="grid">
              <div className="left">
                <Graph {...graphProps} onFull={() => open('graph')} />
                <Trace run={run} key={run.id} busy={busy} />
              </div>
              <Assistant
                run={run}
                key={run.id + mode}
                original={original}
                mode={mode}

                busy={busy}
                review={() => {
                  mark(true)
                  select('candidate')
                  send({ type: 'REVIEW' })
                }}
                configure={() => !busy && open('settings')}
                next={() => request(run.verdict === 'Passed' ? 'wrong' : 'before')}
              />
            </div>
            <footer>
              <span>
                <FlaskConical />
                Sandbox environment
              </span>
              <span>{busy ? progress : mode === 'live' ? aiLabel : 'Local · No paid calls'}</span>
              <span className="local">
                <Activity />
                {!run.at ? 'Sample data' : new Date(run.at).toLocaleString()}
              </span>
            </footer>
          </>
        ) : page === 1 ? (
          <Runs
            runs={runs}
            open={(r) => {
              show(r)
              go(0)
            }}
            home={() => go(0)}
            pinned={pinned}
            pin={pin}
            clear={() => open('clear')}
          />
        ) : (
          <Inspector />
        )}
      </main>
      {panel && (
        <Modal title={titles[panel]} close={close}>
          {panel === 'graph' && <Graph {...graphProps} fullscreen onFull={close} />}
          {panel === 'scenarios' && <Lab />}
          {panel === 'guide' && <Guide />}
          {panel === 'settings' && (
            <Settings
              mode={mode}

              save={(m) => {
                setMode(m)
                close()
              }}
            />
          )}
          {panel === 'contract' && (
            <>
              <p>
                One read from QuickDelivery for Zone A. The price is fixed in paise, so 4,900 means
                ₹49.00.
              </p>
              <pre>{JSON.stringify(spec, null, 2)}</pre>
              <button className="secondary" onClick={() => download('peermend.contract', spec)}>
                <Download />
                Export contract
              </button>
            </>
          )}
          {panel === 'export' && (
            <>
              <p>Save a copy locally. Exports exclude assistant messages.</p>
              <button
                className="option"
                onClick={() =>
                  download('peermend.report', {
                    version: 1,
                    source: run.at ? 'history' : 'example',
                    run,
                    original,
                    contract: spec,
                  })
                }
              >
                Run report · JSON
                <Download />
              </button>
              <button className="option" onClick={() => download('peermend.contract', spec)}>
                Test contract · JSON
                <Download />
              </button>
              {run.verified && (
                <button className="option" onClick={() => download('links.patch', patch(run.peer))}>
                  Verified link patch · JSON
                  <Download />
                </button>
              )}
            </>
          )}
          {panel === 'clear' && (
            <>
              <p>This removes your saved traces and pinned baseline from this browser.</p>
              <div className="actions">
                <button className="secondary" onClick={close}>
                  Cancel
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    history([])
                    pin(undefined)
                    show(initial(peer))
                    close()
                  }}
                >
                  Clear history
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
      {snapshot.matches('review') && (
        <Modal title="Review repair" close={close}>
          <p>
            Update only the delivery link for PizzaHub. The approved migration keeps the same
            courier, input and expected price.
          </p>
          <Diff peer={peer} full />
          <div className="notice">
            <ShieldCheck />
            This preview runs in an isolated caller. No live files are edited.
          </div>
          <div className="actions">
            <button className="secondary" onClick={close}>
              Dismiss
            </button>
            <button className="primary" onClick={() => send({ type: 'TRY' })}>
              Try in sandbox
              <ArrowRight />
            </button>
          </div>
        </Modal>
      )}
      {snapshot.matches('consent') && (
        <Modal title="Allow courier access?" close={close}>
          <p>
            {reproduce
              ? 'Reproduce the original failure, then test the proposed repair in a fresh caller.'
              : variants[variant] + ' · Test one delivery quote for Zone A.'}
          </p>
          <dl>
            <dt>Caller</dt>
            <dd>{location.origin}</dd>
            <dt>Destination</dt>
            <dd>{peer}</dd>
            <dt>Network</dt>
            <dd>
              {reproduce
                ? 'quote_v1 then quote_v2'
                : variant === 'before'
                  ? 'quote_v1'
                  : variant === 'wrong'
                    ? 'wrong/quote_v2'
                    : 'quote_v2'}
            </dd>
            <dt>Action</dt>
            <dd>quote_fee · read only</dd>
            <dt>Input</dt>
            <dd>Zone A · Expected ₹49.00</dd>
            <dt>Model</dt>
            <dd>{mode === 'live' ? aiLabel : 'Scripted responses'}</dd>
          </dl>
          <p className="fine">
            Allow the browser to read the peer’s public files and request up to one quote per test.
            No order will be placed.
            {mode === 'live'
              ? hosted
                ? ' Test prompts and tool results go to Cloudflare.'
                : ' Inference runs on this machine through Ollama.'
              : ''}
          </p>
          <div className="actions">
            <button className="secondary" onClick={decline}>
              Decline
            </button>
            <button className="primary" onClick={approve}>
              Allow and run
              <ArrowRight />
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
async function start() {
  if (!new URLSearchParams(location.search).has('demo')) {
    createRoot(document.getElementById('root')!).render(<Site />)
    return
  }
  document.title = 'Playground · PeerMend'
  const { peer } = await (await fetch('/api/config')).json()
  let temporary = false
  const saved = await get<{ runs: Run[]; pinned?: string }>(storage).catch(() => {
    temporary = true
    return undefined
  })
  createRoot(document.getElementById('root')!).render(
    <Demo
      peer={peer}
      saved={recent(saved?.runs ?? [])}
      baseline={saved?.pinned}
      temporary={temporary}
    />,
  )
}
start().catch(() => {
  document.getElementById('root')!.textContent =
    'PeerMend could not reach the Playground. Check your connection and reload.'
})
function Site() {
  const [hash, update] = useState(location.hash)
  useEffect(() => {
    const route = () => {
      update(location.hash)
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', route)
    return () => removeEventListener('hashchange', route)
  }, [])
  return hash.startsWith('#/') && hash.length > 2 ? <Workspace /> : <Home />
}
