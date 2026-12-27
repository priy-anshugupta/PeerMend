import { Baseline } from './Evidence'
import { hosted, aiLabel } from './environment'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  Download,
  FlaskConical,
  LayoutGrid,
  Layers3,
  Menu,
  Monitor,
  Network,
  Pencil,
  Play,
  Plus,
  ScanSearch,
  Settings2,
  ShieldCheck,
  Square,
  Trash2,
  Wrench,
  X,
  AudioLines,
  History,
  House,
  Link2,
  Moon,
  Sun,
  HardDrive,
  FileCode2,
  Radar,
} from 'lucide-react'
import { Brand } from './Home'
import { Modal } from './Tools'
import { endpoint, makePatch, networkName, type Integration, type Report } from './pair'
import { download } from './presentation'

export const routes = [
  'workbench',
  'traces',
  'inspector',
  'dashboard',
  'agents',
  'diagnosis',
  'repairs',
  'monitoring',
  'docs',
  'settings',
]
export const routeIndex = () => Math.max(0, routes.indexOf(location.hash.slice(2)))
const titles = [
  'Workbench',
  'Execution traces',
  'Inspector',
  'Dashboard',
  'Agent registry',
  'Diagnosis',
  'Repair center',
  'Monitoring',
  'Docs & SDK',
  'Settings',
]
const icons = [
  Layers3,
  History,
  ScanSearch,
  LayoutGrid,
  Boxes,
  AudioLines,
  Wrench,
  Activity,
  BookOpen,
  Settings2,
]
export type Agent = { name: string; url: string; id: string }
export type Watch = { project: Integration; minutes: number }
export function Frame({
  page,
  children,
  dark,
  changeTheme,
  guide,
  watch,
}: {
  page: number
  children: ReactNode
  dark: boolean
  changeTheme: () => void
  guide: () => void
  watch?: Watch
}) {
  const [menu, toggle] = useState(false)
  useEffect(() => {
    toggle(false)
    document.title = titles[page] + ' · PeerMend'
  }, [page])
  const opener = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menu) return
    const desktop = matchMedia('(min-width: 1081px)')
    const dismiss = () => toggle(false)
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss()
    }
    closeButton.current?.focus()
    desktop.addEventListener('change', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      desktop.removeEventListener('change', dismiss)
      document.removeEventListener('keydown', escape)
      opener.current?.focus({ preventScroll: true })
    }
  }, [menu])
  const nav = (index: number) => {
    const Icon = icons[index]
    return (
      <a
        href={'#/' + routes[index]}
        key={index}
        aria-current={page === index ? 'page' : undefined}
        onClick={() => toggle(false)}
      >
        <Icon />
        {titles[index]}
      </a>
    )
  }
  return (
    <div className={'pmStudio ' + (menu ? 'menuActive' : '')}>
      {menu && <button aria-label="Close menu" className="pmMask" onClick={() => toggle(false)} />}
      <aside className="pmSide" id="workspace-menu" aria-label="Workspace navigation">
        <div>
          <Brand />
          <button ref={closeButton} aria-label="Close sidebar" onClick={() => toggle(false)}>
            <X />
          </button>
        </div>
        <small>Workspace</small>
        {[3, 4, 0, 2].map(nav)}
        <small>Observability</small>
        {[1, 5, 6, 7].map(nav)}
        <small>Resources</small>
        <a href="/?demo">
          <FlaskConical />
          Playground
          <ArrowUpRight />
        </a>
        {nav(8)}
        <div className="pmSideEnd">
          {nav(9)}
          <div>
            <HardDrive />
            <div>
              Local workspace<span>Stored in this browser</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="pmDesk" inert={menu}>
        <div className="pmToolbar">
          <button
            ref={opener}
            aria-expanded={menu}
            aria-controls="workspace-menu"
            className="pmHamburger"
            aria-label="Open menu"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <a className="pmHomeLink" href="/" title="Return to homepage">
            <House /> Home
          </a>
          <ChevronRight />
          <b>{titles[page]}</b>
          <div>
            {watch && (
              <a className="pmWatching" href="#/monitoring">
                <Radar /> <span>Monitoring</span>
              </a>
            )}
            <button onClick={guide} aria-label="Guide">
              <BookOpen />
              <span>Guide</span>
            </button>
            <button aria-label="Toggle color theme" onClick={changeTheme}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <a href="#/settings" aria-label="Settings">
              <Settings2 />
            </a>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}
type Props = {
  page: number
  agents: Agent[]
  setAgents: (list: Agent[]) => void
  runs: Report[]
  open: (r: Report) => void
  start: (initial?: Partial<Integration>) => void
  inspect: (url: string) => void
  clearRuns: () => void
  configure: () => void
  model: string
  dark: boolean
  changeTheme: () => void
  watch?: Watch
  setWatch: (w?: Watch) => void
  help: (r: Report) => ReactNode
  receipt: () => void
}
export const identity = (r: Report) =>
  JSON.stringify([r.project.caller, r.project.peer, r.project.slot])
const ms = (r: Report) => r.steps.reduce((s, x) => s + x.ms, 0)
const title = (name: string, description: string, action?: ReactNode) => (
  <div className="pageHeading">
    <div>
      <h1>{name}</h1>
      <p>{description}</p>
    </div>
    {action}
  </div>
)
const status = (r: Report) => (
  <span className={'badge ' + (r.ok ? 'Passed' : 'Failed')}>
    {r.ok ? <CheckCircle2 /> : <CircleAlert />}
    {r.verdict}
  </span>
)
function Registry({ agents, setAgents, start, inspect, runs }: Props) {
  const [draft, set] = useState<Agent>(),
    [err, error] = useState(''),
    [remove, confirm] = useState<Agent>(),
    [filter, search] = useState('')
  const filtered = agents.filter((a) =>
    (a.name + ' ' + a.url).toLowerCase().includes(filter.toLowerCase()),
  )
  const add = (
    <button
      className="primary pmAction"
      onClick={() => {
        set({ name: '', url: '', id: '' })
        error('')
      }}
    >
      <Plus />
      Register agent
    </button>
  )
  return (
    <>
      {title('Agent registry', 'Save the public networks you work with on this device.', add)}
      <section className="card">
        <div className="bar">
          <Boxes />
          <h2>Registered agents · {agents.length}</h2>
          <input
            className="pmSearch"
            type="search"
            placeholder="Search agents"
            aria-label="Search agents"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        {filtered.map((a) => (
          <div key={a.id} className="pmAgent">
            <div className="pmGlyph">
              <Network />
            </div>
            <div>
              <b>{a.name}</b>
              <p>{a.url}</p>
            </div>
            <div className="controls">
              <button className="secondary" onClick={() => inspect(a.url)}>
                Inspect
              </button>
              <button className="secondary" onClick={() => start({ caller: a.url })}>
                Connect
                <ArrowRight />
              </button>
              <button
                className="icon"
                aria-label={'Edit ' + a.name}
                onClick={() => {
                  set(a)
                  error('')
                }}
              >
                <Pencil />
              </button>
              <button className="icon" aria-label={'Remove ' + a.name} onClick={() => confirm(a)}>
                <Trash2 />
              </button>
            </div>
          </div>
        ))}
        {!filtered.length && (
          <Blank
            icon={Boxes}
            title={agents.length ? undefined : 'No agents registered'}
            text={
              agents.length
                ? 'No matching agents'
                : 'Register a network to reuse it in the workbench.'
            }
          />
        )}
      </section>
      {draft && (
        <Modal title={draft.id ? 'Edit agent' : 'Register agent'} close={() => set(undefined)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              try {
                const url = endpoint(draft.url).href
                if (agents.some((a) => a.url === url && a.id !== draft.id))
                  throw Error('This URL is already registered.')
                const entry = {
                  url,
                  name: draft.name.trim() || networkName(url),
                  id: draft.id || crypto.randomUUID(),
                }
                setAgents(
                  draft.id
                    ? agents.map((a) => (a.id === draft.id ? entry : a))
                    : [...agents, entry],
                )
                search('')
                set(undefined)
              } catch (e) {
                error((e as Error).message)
              }
            }}
          >
            <label>
              Display name
              <input
                className="field"
                value={draft.name}
                maxLength={65}
                placeholder="Use network name"
                onChange={(e) => set({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              Network URL
              <input
                className="field"
                required
                type="url"
                maxLength={700}
                value={draft.url}
                placeholder="Full HTTPS network URL"
                onChange={(e) => set({ ...draft, url: e.target.value })}
                list="pastURLs"
              />
            </label>
            <datalist id="pastURLs">
              {[...new Set(runs.flatMap((r) => [r.project.caller, r.project.peer]))].map((url) => (
                <option key={url}>{url}</option>
              ))}
            </datalist>
            <p>
              Saving a URL makes no requests. Use Inspect when you’re ready to check the published
              files.
            </p>
            {err && (
              <p role="alert" className="errorText">
                {err}
              </p>
            )}
            <button className="primary wide">Save agent</button>
          </form>
        </Modal>
      )}
      {remove && (
        <Modal title="Remove agent?" close={() => confirm(undefined)}>
          <p>
            Remove {remove.name} from this registry? Existing reports and monitoring will remain
            unchanged.
          </p>
          <button
            className="primary"
            onClick={() => {
              setAgents(agents.filter((a) => a.id !== remove.id))
              confirm(undefined)
            }}
          >
            Remove agent
          </button>
        </Modal>
      )}
    </>
  )
}
function Blank({
  text,
  action,
  title,
  icon: Icon = ScanSearch,
}: {
  text: string
  action?: ReactNode
  title?: string
  icon?: typeof ScanSearch
}) {
  return (
    <div className="pmBlank">
      <div className="pmGlyph">
        <Icon />
      </div>
      {title && <h3>{title}</h3>}
      <p>{text}</p>
      {action}
    </div>
  )
}
function Reports({ items, open }: { items: Report[]; open: Props['open'] }) {
  return (
    <>
      {items.map((r) => (
        <button key={r.id} className="saved" onClick={() => open(r)}>
          {status(r)}
          <b>{r.project.name}</b>
          <small>
            {new Date(r.at).toLocaleString()} · {ms(r)} ms
          </small>
          <ArrowRight />
        </button>
      ))}
    </>
  )
}
function Chart({ items, open }: { items: Report[]; open: Props['open'] }) {
  const ordered = [...items].reverse(),
    max = Math.max(...items.map(ms), 1)
  return (
    <div className="card pmChart">
      <div className="bar">
        <Activity />
        <h2>Check duration</h2>
        <span className="time">ms · oldest first</span>
      </div>
      {items.length ? (
        <>
          <div className="pmBars">
            {ordered.map((r) => (
              <button
                key={r.id}
                aria-label={r.project.name + ' ' + ms(r) + ' ms'}
                title={
                  r.project.name + ' · ' + new Date(r.at).toLocaleString() + ' · ' + ms(r) + ' ms'
                }
                onClick={() => open(r)}
              >
                <small>{ms(r)}</small>
                <i
                  className={r.ok ? 'ok' : ''}
                  style={{ height: Math.max(3, (ms(r) / max) * 82) + '%' }}
                />
              </button>
            ))}
          </div>
          <p className="pmLegend">Green indicates a match. Orange indicates a failed check.</p>
        </>
      ) : (
        <Blank text="Timing appears after the first published check." />
      )}
    </div>
  )
}
function Topology({
  items,
  agents,
  open,
}: {
  items: Report[]
  agents: Agent[]
  open: Props['open']
}) {
  const name = (url: string) => agents.find((a) => a.url === url)?.name || networkName(url)
  return (
    <section className="card">
      <div className="bar">
        <Network />
        <h2>Connection map</h2>
        <span className="time">
          {items.length} {items.length === 1 ? 'link' : 'links'}
        </span>
      </div>
      <div className="pmMap">
        {items.map((r) => (
          <button
            key={r.id}
            onClick={() => open(r)}
            title={r.project.caller + ' → ' + r.project.peer}
          >
            <b>
              <Network />
              <span>{name(r.project.caller)}</span>
            </b>
            <div className={r.ok ? 'ok' : ''}>
              <span>{r.project.slot || r.verdict}</span>
              <ArrowRight />
            </div>
            <b>
              <Network />
              <span>{name(r.project.peer)}</span>
            </b>
          </button>
        ))}
      </div>
    </section>
  )
}
function Docs({ receipt }: Props) {
  return (
    <>
      {title(
        'Docs & SDK',
        'Connect networks and verify results from your own staging site.',
        <a className="primary" href="/peermend.js" download>
          <Download />
          Download adapter
        </a>,
      )}
      <article className="card pmArticle pmDocs">
        <h2>01 &nbsp; Publish the network</h2>
        <p>
          Use an HTTPS URL ending with the exact network name. Its parent directory must serve{' '}
          <code>agent-manifest.json</code>. In the networks array, each entry needs a unique name, a
          front_man and a same-origin hocon path to a JSON graph. Allow read access from{' '}
          <code>{location.origin}</code>. Files must be under 512 KB and served without redirects or
          credentials.
        </p>
        <a href="#/inspector">
          Check a manifest <ArrowRight />
        </a>
        <h2>02 &nbsp; Test the handoff</h2>
        <p>
          Choose a caller and the intended peer. Use a direct reference or a link in the caller’s{' '}
          <code>links.json</code> under networks → caller name → link name. Specify the link name
          for ambiguous routes. Approve the two destinations to run a public check. Open the trace
          to find the first failed step.
        </p>
        <a href="#/workbench">
          Open workbench <ArrowRight />
        </a>
        <h2>03 &nbsp; Capture action evidence</h2>
        <p>
          Download the adapter and import observeRead from the saved JavaScript module in your
          staging app. Attach it once to the Cognizant Engine before running your authorized read.
        </p>
        <pre>
          observeRead(engine, {'{'} caller, peer, action, project, onReceipt {'}'}) → detach
        </pre>
        <p>
          Supply full caller and peer network URLs and the exact action name. The caller must share
          the current origin. Define project to select non-sensitive result fields. Use onReceipt to
          save the resulting object as JSON. Call detach when finished. The adapter never initiates
          an action.
        </p>
        <p>
          Enter an independent expected JSON result and compare the receipt locally. The comparison
          checks the supplied data. It does not authenticate the file or repeat the action.
        </p>
        <button className="secondary" onClick={receipt}>
          <FileCode2 />
          Check receipt
        </button>
        <h2>04 &nbsp; Validate a repair</h2>
        <p>
          Only same-origin link replacements qualify. Review the diff, approve a fresh read and test
          the change in memory. Apply the exported JSON Patch to the caller’s links.json through
          your normal release workflow. Recheck the published link afterwards.
        </p>
        <h2>05 &nbsp; Assistant settings</h2>
        <p>
          Guided help is built in.{' '}
          {hosted
            ? 'When enabled in Settings, Workers AI processes your questions and selected evidence on Cloudflare.'
            : 'To enable local AI, run Ollama with qwen3:1.7b installed and select Local AI in Settings.'}{' '}
          The assistant uses read-only evidence tools. Always check its interpretation against your
          traces.
        </p>
        <a href="#/settings">
          Model settings <ArrowRight />
        </a>
      </article>
    </>
  )
}
function Preferences({ configure, model, changeTheme, dark, clearRuns, runs, agents }: Props) {
  const [info, set] = useState('Checking model settings…'),
    [motion, toggle] = useState(document.documentElement.dataset.motion !== 'off')
  useEffect(() => {
    fetch(hosted ? '/api/hosted/status' : '/api/local/status')
      .then((r) => r.json())
      .then((v) =>
        set(
          hosted
            ? v.ready
              ? 'Workers AI configured. Questions and evidence are processed by Cloudflare.'
              : 'Hosted AI is disabled. Guided help is available.'
            : v.ready
              ? 'Qwen 3 is available on this computer.'
              : 'Ollama or qwen3:1.7b is offline.',
        ),
      )
      .catch(() => set('Model unavailable.'))
  }, [])
  return (
    <>
      {title('Settings', 'Preferences for this browser.')}
      <div className="card pmPrefs">
        <div>
          <Monitor />
          <div>
            <b>Appearance</b>
            <p>{dark ? 'Graphite' : 'Daylight'} theme in the workspace</p>
          </div>
          <button className="secondary" onClick={changeTheme}>
            Use {dark ? 'light' : 'dark'} theme
          </button>
        </div>
        <div>
          <Play />
          <div>
            <b>Motion</b>
            <p>Homepage video and interface transitions</p>
          </div>
          <button
            className="secondary"
            onClick={() => {
              const next = motion ? 'off' : 'on'
              toggle(!motion)
              document.documentElement.dataset.motion = next
              try {
                localStorage.setItem('pm-motion', next)
              } catch {}
            }}
          >
            {motion ? 'Reduce motion' : 'Enable motion'}
          </button>
        </div>
        <div>
          <AudioLines />
          <div>
            <b>{model ? aiLabel : 'Guided help'}</b>
            <p>{info}</p>
          </div>
          <button className="secondary" onClick={configure}>
            Change model
          </button>
        </div>
        <div>
          <ShieldCheck />
          <div>
            <b>Network permissions</b>
            <p>
              Approval is required for each inspection or test. A monitor can repeat approved reads
              while this tab is visible.
            </p>
          </div>
          <a href="#/monitoring" className="secondary">
            Manage monitors
          </a>
        </div>
        <div>
          <HardDrive />
          <div>
            <b>Browser data</b>
            <p>
              {agents.length} registered {agents.length === 1 ? 'agent' : 'agents'} and{' '}
              {runs.length} saved {runs.length === 1 ? 'check' : 'checks'}. Up to 20 checks for
              seven days. Manage saved URLs in the registry.
            </p>
          </div>
          <button className="secondary" onClick={() => download('workspace', { agents, runs })}>
            <Download />
            Export
          </button>
          <button disabled={!runs.length} className="secondary" onClick={clearRuns}>
            Clear history
          </button>
        </div>
      </div>
    </>
  )
}
export function ConsolePages(p: Props) {
  const { page, runs, agents, watch, setWatch, start, open } = p
  const [filter, search] = useState(''),
    [kind, setKind] = useState('all'),
    [chosen, pick] = useState(''),
    [minutes, frequency] = useState(5),
    [approval, confirm] = useState(false)
  const live = runs.filter((r) => !r.preview)
  const latest = live.filter((r, i) => live.findIndex((a) => identity(a) === identity(r)) === i)
  const failures = latest.filter((r) => !r.ok),
    issues = failures.filter((r) => r.change)
  const regressed = failures.filter((r) => live.filter((a) => identity(a) === identity(r))[1]?.ok)
  const list = page === 5 ? [...failures, ...latest.filter((r) => r.ok)] : latest
  const report = list.find((a) => identity(a) === chosen) ?? list[0]
  const history = live.filter((a) => report && identity(a) === identity(report))
  const choose = report && (
    <select
      aria-label="Selected connection"
      className="field pmSelect"
      value={identity(report)}
      onChange={(e) => pick(e.target.value)}
    >
      {list.map((r) => (
        <option key={r.id} value={identity(r)}>
          {r.project.name} · {r.verdict}
        </option>
      ))}
    </select>
  )
  const add = (
    <button className="primary pmAction" onClick={() => start()}>
      <Plus />
      New integration
    </button>
  )
  const missing =
    page === 7 ? (
      <Blank
        icon={Radar}
        title="No connection to monitor"
        text="Check a connection in the workbench first. Then choose how often to check it again."
        action={add}
      />
    ) : page === 5 ? (
      <Blank
        icon={AudioLines}
        title="No checks to diagnose"
        text="Test a connection to see where the handoff stopped and what to try next."
        action={add}
      />
    ) : (
      <Blank
        icon={History}
        title="No traces yet"
        text="Your first connection check will record each step, its duration and the result."
        action={add}
      />
    )
  if (page === 4) return <Registry {...p} />
  if (page === 8) return <Docs {...p} />
  if (page === 9) return <Preferences {...p} />
  if (page === 1) {
    const items = runs.filter(
      (r) =>
        (kind === 'all' || (r.preview ? 'preview' : r.ok ? 'passed' : 'failed') === kind) &&
        (r.project.name + ' ' + r.verdict + ' ' + r.project.caller + ' ' + r.project.peer)
          .toLowerCase()
          .includes(filter.toLowerCase()),
    )
    return (
      <>
        {title(
          'Execution traces',
          'Open a report to see the steps, timing and evidence.',
          runs.length > 0 && (
            <button className="secondary" onClick={p.clearRuns}>
              <Trash2 />
              Clear history
            </button>
          ),
        )}
        <div className="card">
          <div className="bar pmTraceFilters">
            <History />
            <h2>Checks · {items.length}</h2>
            <input
              className="pmSearch"
              type="search"
              aria-label="Search traces"
              placeholder="Search traces"
              value={filter}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Trace filter"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="all">All checks</option>
              <option value="passed">Passed</option>
              <option value="failed">Failed</option>
              <option value="preview">Previews</option>
            </select>
          </div>
          {items.length ? (
            <Reports items={items} open={open} />
          ) : runs.length ? (
            <Blank text="No matching traces." />
          ) : (
            missing
          )}
        </div>
      </>
    )
  }
  if (page === 5) {
    const failure = report?.steps.find((x) => x.status === 'error')
    return (
      <>
        {title('Diagnosis', 'Start with the first failed step in a published check.', choose)}
        {report ? (
          <div className="pmSplit">
            <div className="card pmArticle">
              {status(report)}
              <h2>{failure?.label || 'Published link matched'}</h2>
              <p>{report.summary}</p>
              <h3>Next step</h3>
              <p>
                {report.change
                  ? 'Review the proposed binding, then test it in a local copy.'
                  : report.ok
                    ? 'Verify the action result with a receipt from your caller.'
                    : 'Confirm the published configuration with the network owner and run a fresh check.'}
              </p>
              <button className="secondary" onClick={() => open(report)}>
                View trace <ArrowRight />
              </button>
            </div>
            {p.help(report)}
          </div>
        ) : (
          <div className="card">{missing}</div>
        )}
      </>
    )
  }
  if (page === 6) {
    return (
      <>
        {title(
          'Repair center',
          'Review same-origin link changes. Previews never update published files.',
        )}
        <div className="card">
          <div className="bar">
            <Wrench />
            <h2>Eligible repairs · {issues.length}</h2>
          </div>
          {issues.map((r) => {
            const proof = runs.find((a) => a.preview && identity(a) === identity(r) && a.at > r.at)
            const verified = proof?.ok && proof.change?.fingerprint === r.change?.fingerprint
            return (
              <div className="pmArticle" key={r.id}>
                <h3>{r.project.name}</h3>
                <p>{r.summary}</p>
                <pre>
                  − {r.change!.before}
                  {'\n'}+ {r.change!.after}
                </pre>
                <div className="controls">
                  <button className="secondary" onClick={() => open(r)}>
                    Open for review <ArrowRight />
                  </button>
                  {verified && (
                    <button
                      className="primary"
                      onClick={() => download('links.patch', makePatch(r.change!))}
                    >
                      <Download />
                      Export tested patch
                    </button>
                  )}
                </div>
              </div>
            )
          })}
          {!issues.length && (
            <Blank
              icon={Wrench}
              text={
                failures.length
                  ? 'These failures need manual review. No automatic link changes qualify.'
                  : 'No pending link repairs.'
              }
              action={
                !runs.length ? (
                  add
                ) : (
                  <a href="#/diagnosis">
                    Review diagnosis <ArrowRight />
                  </a>
                )
              }
            />
          )}
        </div>
        <section className="card pmBelow">
          <div className="bar">
            <History />
            <h2>Preview history</h2>
          </div>
          {runs.some((r) => r.preview) ? (
            <Reports items={runs.filter((r) => r.preview)} open={open} />
          ) : (
            <Blank icon={History} text="Reviewed changes will appear here after a preview." />
          )}
        </section>
      </>
    )
  }
  if (page === 7)
    return (
      <>
        {title(
          'Monitoring',
          'Track one published connection while the workspace tab is visible.',
          choose,
        )}
        {report ? (
          <>
            <section className="card pmArticle">
              <h3>{watch ? 'Monitoring · ' + watch.project.name : 'Schedule checks'}</h3>
              <p>
                {watch
                  ? 'Checking every ' +
                    watch.minutes +
                    ' min. Monitoring ends when you stop it, reload or leave the workspace.'
                  : 'Read both manifests, graphs and caller links on a schedule. Switching tabs pauses new checks.'}
              </p>
              <div className="controls">
                {watch ? (
                  <button className="secondary" onClick={() => setWatch()}>
                    <Square />
                    Stop monitoring
                  </button>
                ) : (
                  <>
                    <select
                      aria-label="Check interval"
                      value={minutes}
                      onChange={(e) => frequency(+e.target.value)}
                    >
                      {[1, 5, 15, 30].map((n) => (
                        <option value={n} key={n}>
                          Every {n} min
                        </option>
                      ))}
                    </select>
                    <button className="primary" onClick={() => confirm(true)}>
                      <Play />
                      Start monitoring
                    </button>
                  </>
                )}
                <button className="secondary" onClick={() => open(report)}>
                  View latest check <ArrowRight />
                </button>
              </div>
            </section>
            {approval && (
              <Modal title="Allow recurring checks?" close={() => confirm(false)}>
                <p>
                  Read public configuration every {minutes} min from these two networks while this
                  workspace is visible. Each host can see requests. Results are saved in this
                  browser. No inference or agent actions.
                </p>
                <pre>
                  {report.project.caller}
                  {'\n'}
                  {report.project.peer}
                </pre>
                <button
                  className="primary"
                  onClick={() => {
                    setWatch({ minutes, project: report.project })
                    confirm(false)
                  }}
                >
                  Allow recurring checks
                </button>
              </Modal>
            )}
            <div className="pmSplit pmBelow">
              <Chart items={history} open={open} />
              <section className="card">
                <div className="bar">
                  <CircleAlert />
                  <h2>New regressions · All links</h2>
                </div>
                {regressed.length ? (
                  <Reports items={regressed} open={open} />
                ) : (
                  <Blank text="No links changed from passing to failing in the latest checks." />
                )}
              </section>
            </div>
            <Baseline key={identity(report)} history={history} />
            <section className="card pmBelow">
              <div className="bar">
                <History />
                <h2>Connection history</h2>
              </div>
              <Reports items={history} open={open} />
            </section>
          </>
        ) : (
          <section className="card">{missing}</section>
        )}
      </>
    )
  const stats = [
    ['Registered agents', agents.length, Boxes, 'agents'],
    ['Healthy links', latest.length - failures.length, CheckCircle2, 'monitoring'],
    ['Failing links', failures.length, CircleAlert, 'diagnosis'],
    [
      'Avg. check time',
      live.length ? Math.round(live.reduce((v, r) => v + ms(r), 0) / live.length) + ' ms' : '—',
      Clock3,
      'traces',
    ],
  ] as const
  return (
    <>
      {title('Dashboard', 'Latest published checks across your workspace.', add)}
      <div className="pmStats">
        {stats.map(([label, value, Icon, href]) => (
          <a className="card" key={label} href={'#/' + href}>
            <div>
              <Icon />
              {label}
              <ArrowUpRight />
            </div>
            <strong>{value}</strong>
          </a>
        ))}
      </div>
      {latest.length ? (
        <div className="pmSplit">
          <Topology items={latest} open={open} agents={agents} />
          <Chart items={live} open={open} />
        </div>
      ) : (
        <div className="pmOnboard">
          <small>GETTING STARTED</small>
          <h2>Test your first handoff.</h2>
          <p>Connect a caller to its intended peer and check the route before running an action.</p>
          <div className="controls">
            <a className="secondary" href="#/agents">
              <Boxes />
              {agents.length ? 'Agent registry' : 'Register agents'}
            </a>
            <a href="#/docs">
              Read the guide <ArrowRight />
            </a>
          </div>
        </div>
      )}
      <div className="pmSplit pmBelow">
        <section className="card">
          <div className="bar">
            <History />
            <h2>Recent checks</h2>
            <a className="pmMore" href="#/traces">
              View all <ChevronRight />
            </a>
          </div>
          {runs.length ? (
            <Reports items={runs.slice(0, 4)} open={open} />
          ) : (
            <Blank icon={History} text="Your latest traces and previews will appear here." />
          )}
        </section>
        <section className="card">
          <div className="bar">
            <CircleAlert />
            <h2>Needs attention</h2>
          </div>
          {failures.length ? (
            <Reports items={failures} open={open} />
          ) : (
            <Blank
              icon={latest.length ? CheckCircle2 : CircleAlert}
              text={
                latest.length
                  ? 'All latest published checks passed.'
                  : 'Failures and suggested repairs will appear here.'
              }
            />
          )}
        </section>
      </div>
    </>
  )
}
