import { Evidence } from './Evidence'
import { aiLabel, aiOffline } from './environment'
import { useState, useEffect, useRef } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUp,
  AudioLines,
  Check,
  ChevronDown,
  CircleDashed,
  Download,
  FileCode2,
  History,
  Link2,
  LoaderCircle,
  Play,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react'
import { get, set } from 'idb-keyval'
import { Frame, ConsolePages, routeIndex, routes, type Watch, type Agent } from './Console'
import { Graph } from './Workbench'
import { Modal, Inspector, Settings } from './Tools'
import { askNetwork, type Mode } from './core'
import { download, duration } from './presentation'
import {
  makePatch,
  networkName,
  testPair,
  validate,
  type Integration,
  type Report,
  type ProbeStep,
} from './pair'

const blank: Integration = { name: '', caller: '', peer: '', slot: '' }
const storage = 'peermend-integrations-v1'
const current = (runs: Report[]) => runs.filter((r) => Date.now() - r.at < 604800000).slice(0, 20)
type Panel =
  'guide' | 'settings' | 'consent' | 'repair' | 'details' | 'expand' | 'clear' | 'receipt' | null

function Help({ report, mode, configure }: { report?: Report; mode: Mode; configure: () => void }) {
  const [question, edit] = useState(''),
    [answer, reply] = useState(''),
    [loading, wait] = useState(false)
  async function ask(q: string) {
    if (!q.trim() || loading) return
    edit('')
    if (mode === 'scripted') {
      if (/receipt|result|action/i.test(q))
        reply(
          'Use Check receipt to compare a read from your own staging caller with an independent expectation. Public files alone cannot prove an action ran.',
        )
      else if (/link name|slot/i.test(q))
        reply(
          'A named link is a key in links.json under networks → your caller network. Leave it empty to detect one unambiguous link, or supply a name to select a specific one.',
        )
      else if (/URL|connect|network/i.test(q))
        reply(
          'Use an HTTPS URL ending in the published network name. Its sibling agent-manifest.json must list that network. The peer URL identifies the intended destination.',
        )
      else
        reply(
          report?.summary ??
            'Enter your caller and peer network URLs. PeerMend checks both manifests, inspects their front agents and compares the published link with your intended destination.',
        )
      return
    }
    wait(true)
    try {
      reply(
        await askNetwork(q, {
          read_case: {
            scope: 'public file check',
            summary: report?.summary,
            state: report?.verdict ?? 'No checks yet',
          },
          read_verdict: { verdict: report?.verdict ?? 'Not tested', actionExecuted: false },
          read_evidence:
            report?.steps.map(({ label, status }, i) => ({ id: 'E' + i, label, status })) ?? [],
          compare_release: { mismatch: !!report?.change },
          list_candidates: report?.change ? ['binding'] : [],
          preview_candidate: report?.change
            ? { kind: 'same-origin link replacement', approved: report.preview }
            : { available: false },
        }),
      )
    } catch {
      reply(aiOffline)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="card help">
      <div className="bar">
        <div className="spark">
          <AudioLines />
        </div>
        <h2>Mend assistant</h2>
        <button className="guided" onClick={configure}>
          {mode === 'live' ? aiLabel : 'Guided'}
          <ChevronDown />
        </button>
      </div>
      <div className="helpBody">
        <p aria-live="polite">
          {loading
            ? 'Reading the integration…'
            : answer ||
              (report
                ? report.summary
                : 'Start with the network that makes the request. Then add the peer it should reach. I can help you find the right URLs or understand a failed check.')}
        </p>
      </div>
      <div className="ask">
        <div className="prompts">
          {[
            report ? 'Explain this check' : 'Which URLs do I need?',
            'What is a link name?',
            'Check a receipt',
          ].map((q) => (
            <button key={q} onClick={() => ask(q)}>
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            ask(question)
          }}
        >
          <input
            data-agent-check="input"
            value={question}
            maxLength={800}
            onChange={(e) => edit(e.target.value)}
            placeholder="Ask about your integration…"
            aria-label="Ask Mend"
          />
          <button
            className="send"
            data-agent-check="send"
            aria-label="Send question"
            disabled={loading || !question.trim()}
          >
            <ArrowUp />
          </button>
        </form>
      </div>
    </div>
  )
}
export function Workspace() {
  const [dark, theme] = useState(() => document.documentElement.dataset.theme === 'dark')
  const page = routeIndex()
  function visit(n: number) {
    location.hash = '/' + routes[n]
  }
  const [agents, setAgents] = useState<Agent[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('pm-agents') || '[]')
    } catch {
      return []
    }
  })
  const [target, inspect] = useState(''),
    [watch, setWatch] = useState<Watch>()
  const [panel, show] = useState<Panel>(null)
  const [project, update] = useState<Integration>(blank),
    [report, select] = useState<Report>()
  const [mode, setMode] = useState<Mode>('scripted'),
    [runs, save] = useState<Report[]>([]),
    [error, fail] = useState('')
  const [busy, pending] = useState(false),
    [steps, progress] = useState<ProbeStep[]>([]),
    [preview, repair] = useState(false)
  const [offline, localOnly] = useState(false),
    [ready, init] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem('pm-agents', JSON.stringify(agents))
    } catch {
      localOnly(true)
    }
  }, [agents])
  useEffect(() => {
    if (!watch) return
    let active = true,
      reading = false
    const timer = setInterval(async () => {
      if (document.hidden || reading) return
      reading = true
      try {
        const r = await testPair(watch.project)
        if (active) save((prev) => current([r, ...prev]))
      } catch {
        if (active) setWatch(undefined)
      } finally {
        reading = false
      }
    }, watch.minutes * 60000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [watch])
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    get<Report[]>(storage)
      .then((list) => {
        const recent = current(list ?? [])
        save(recent)
        if (recent[0]) {
          select(recent[0])
          update(recent[0].project)
        }
      })
      .catch(() => localOnly(true))
      .finally(() => init(true))
  }, [])
  useEffect(() => {
    if (ready) set(storage, runs).catch(() => localOnly(true))
  }, [runs, ready])
  function changeTheme() {
    const name = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = name
    theme(!dark)
    try {
      localStorage.setItem('pm-theme', name)
    } catch {}
  }
  function clear() {
    update(blank)
    fail('')
    select(undefined)
    visit(0)
    progress([])
    setTimeout(() => form.current?.querySelector('input')?.focus(), 20)
  }
  function open(r: Report) {
    if (busy) return
    update(r.project)
    select(r)
    visit(0)
    fail('')
    progress([])
  }
  function close() {
    show(null)
  }
  function request(fix = false) {
    fail('')
    try {
      const p = validate(project)
      update(p)
      repair(fix)
      show('consent')
    } catch (e) {
      fail((e as Error).message)
    }
  }
  async function run() {
    close()
    pending(true)
    progress([])
    try {
      const r = await testPair(project, preview ? report?.change : undefined, progress)
      save((prev) => current([r, ...prev]))
      select(r)
    } catch {
      fail('Check interrupted. Review both network URLs.')
    } finally {
      pending(false)
    }
  }
  const pair = {
    caller: networkName(project.caller) || 'Caller agent',
    peer: networkName(project.peer) || 'Peer agent',
    link: project.slot || 'handoff',
    pass: !!report?.ok,
    idle: !report,
    status: report ? (report.ok ? 'Matched' : 'Check failed') : 'Awaiting test',
  }
  const graph = {
    pair,
    busy,
    onFull: () => show(panel === 'expand' ? null : 'expand'),
    onContract: () => show('details'),
  }

  const panelTitle = {
    settings: 'Model settings',
    guide: 'Using PeerMend',
    consent: 'Approve network check',
    expand: 'Agent handoff',
    details: 'Connection details',
    repair: 'Review link repair',
    clear: 'Clear saved integrations?',
    receipt: 'Check an action receipt',
  }
  const changes = report?.change
  const latest = runs.find(
    (r) =>
      !r.preview &&
      r.id !== report?.id &&
      r.at < (report?.at ?? 0) &&
      r.project.caller === project.caller &&
      r.project.peer === project.peer &&
      r.project.slot === project.slot,
  )
  const input = (k: keyof Integration, label: string, hint: string, required = false) => (
    <label>
      {label}
      {!required && <small>Optional</small>}
      <input
        className="field"
        list={required ? 'registered' : undefined}
        value={project[k]}
        onChange={(e) => {
          update((p) => ({ ...p, [k]: e.target.value }))
          fail('')
        }}
        placeholder={hint}
        required={required}
        type={required ? 'url' : 'text'}
        maxLength={required ? 700 : 70}
      />
    </label>
  )
  return (
    <>
      <Frame
        page={page}
        dark={dark}
        changeTheme={changeTheme}
        guide={() => show('guide')}
        watch={watch}
      >
        {page === 0 && (
          <datalist id="registered">
            {agents.map((a) => (
              <option value={a.url} key={a.id}>
                {a.name}
              </option>
            ))}
          </datalist>
        )}
        <main className="shell workspace">
          {offline && <p>Local history is unavailable in this session.</p>}
          {busy && page !== 0 && (
            <a href="#/workbench" className="notice">
              Connection check in progress <ArrowRight />
            </a>
          )}
          {page === 0 ? (
            <>
              <div className="pageHeading">
                <div>
                  <div className="title">
                    <h1>{report ? project.name : 'Agent workbench'}</h1>
                    {report && !busy && (
                      <span className={'badge ' + (report.ok ? 'Passed' : 'Failed')}>
                        {report.ok ? <Check /> : <X />}
                        {report.verdict}
                      </span>
                    )}
                  </div>
                  <p>
                    {report
                      ? 'Public configuration · ' + new Date(report.at).toLocaleString()
                      : 'Connect two agent networks to test the handoff between them.'}
                  </p>
                </div>
                <div className="controls">
                  {report ? (
                    <>
                      <button className="secondary" disabled={busy} onClick={clear}>
                        <Plus />
                        New integration
                      </button>
                      <button
                        className="secondary"
                        onClick={() => download('peermend-report', report)}
                      >
                        <Download />
                        Export
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="secondary" onClick={() => show('receipt')}>
                        <FileCode2 />
                        Check receipt
                      </button>
                      <a href="/?demo" className="secondary">
                        <Play />
                        Playground
                      </a>
                    </>
                  )}
                </div>
              </div>
              <div className={report || busy ? 'grid hasChecks' : 'grid'}>
                <div className="left">
                  <Graph {...graph} />
                  {(busy || report) && (
                    <section className="card checks">
                      <div className="bar">
                        <Activity />
                        <h2>Connection checks</h2>
                        <span className="time">Public files only</span>
                      </div>
                      {(busy ? steps : (report?.steps ?? [])).map((s, i) => (
                        <div className={'checkRow ' + s.status} key={i}>
                          <span className="circle">
                            {s.status === 'ok' ? (
                              <Check />
                            ) : s.status === 'error' ? (
                              <X />
                            ) : (
                              <CircleDashed />
                            )}
                          </span>
                          <b>{s.label}</b>
                          <span>{s.detail}</span>
                          <small>{duration(s.ms)}</small>
                        </div>
                      ))}
                      {busy && <p className="note">Reading public configuration…</p>}
                    </section>
                  )}
                  <Help
                    key={(report?.id ?? 'new') + mode}
                    report={report}
                    mode={mode}
                    configure={() => show('settings')}
                  />
                </div>
                <div className="card configuration">
                  <div className="bar">
                    <Link2 />
                    <h2>{report ? 'Integration details' : 'New integration'}</h2>
                  </div>
                  {!report ? (
                    <form
                      ref={form}
                      onSubmit={(e) => {
                        e.preventDefault()
                        request()
                      }}
                    >
                      <fieldset disabled={busy || !ready}>
                        {input('name', 'Integration name', 'Name this connection')}
                        {input(
                          'caller',
                          'Caller network URL',
                          'Select or paste the caller URL',
                          true,
                        )}
                        {input('peer', 'Peer network URL', 'Select or paste the peer URL', true)}
                        {input('slot', 'Link name', 'Detect automatically')}
                        {error && (
                          <p className="errorText" role="alert">
                            {error}
                          </p>
                        )}
                        <button className="primary wide actionOrange" type="submit">
                          {busy ? <LoaderCircle className="spin" /> : <Play />}{' '}
                          {busy ? 'Checking…' : 'Test connection'}
                        </button>
                        <p className="note">
                          <ShieldCheck />
                          Read-only · Approval before contact
                        </p>
                      </fieldset>
                    </form>
                  ) : (
                    <div className="results">
                      <h3>{report.verdict}</h3>
                      <p>{report.summary}</p>
                      {changes && (
                        <div className="diff">
                          <div>
                            <FileCode2 />
                            links.json
                          </div>
                          <code>− {changes.before}</code>
                          <code>+ {changes.after}</code>
                        </div>
                      )}
                      {changes &&
                        (!report.preview ? (
                          <button
                            className="primary wide"
                            onClick={() => show('repair')}
                            disabled={busy}
                          >
                            Review repair
                            <ArrowRight />
                          </button>
                        ) : (
                          <button
                            className="primary wide"
                            onClick={() => download('links.patch', makePatch(changes))}
                          >
                            <Download />
                            Export preview patch
                          </button>
                        ))}
                      <Evidence report={report} prior={latest} />
                      <button
                        className="primary wide actionOrange"
                        disabled={busy}
                        onClick={() => request()}
                      >
                        <Play />
                        Check published link
                      </button>
                      <button
                        className="secondary wide"
                        disabled={busy}
                        onClick={() => {
                          select(undefined)
                          progress([])
                        }}
                      >
                        Edit integration
                      </button>
                      <button className="secondary wide" onClick={() => show('receipt')}>
                        Check receipt
                      </button>
                      <p className="fine">
                        No action executed. Use a receipt from your own caller to check a business
                        result.
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <footer>
                <span>
                  <ShieldCheck />
                  {mode === 'live' ? aiLabel : 'Local mode · No paid API calls'}
                </span>
                <span className="local">
                  <History />
                  {runs.length} saved {runs.length === 1 ? 'check' : 'checks'}
                </span>
              </footer>
            </>
          ) : page === 2 ? (
            <Inspector initial={target} />
          ) : (
            <ConsolePages
              key={page}
              page={page}
              agents={agents}
              setAgents={setAgents}
              runs={runs}
              open={open}
              start={(initial) => {
                if (busy) {
                  visit(0)
                  return
                }
                clear()
                update({ ...blank, ...initial })
              }}
              inspect={(url) => {
                inspect(url)
                visit(2)
              }}
              clearRuns={() => show('clear')}
              configure={() => show('settings')}
              model={mode === 'live' ? 'local' : ''}
              dark={dark}
              changeTheme={changeTheme}
              watch={watch}
              setWatch={setWatch}
              help={(r) => (
                <Help key={r.id + mode} report={r} mode={mode} configure={() => show('settings')} />
              )}
              receipt={() => show('receipt')}
            />
          )}
        </main>
      </Frame>
      {panel && (
        <Modal title={panelTitle[panel]} close={close}>
          {panel === 'settings' && (
            <Settings
              mode={mode}
              save={(m) => {
                setMode(m)
                close()
              }}
            />
          )}
          {panel === 'expand' && <Graph {...graph} fullscreen />}
          {panel === 'details' && (
            <>
              <p>
                Both URLs identify a published network. The last path segment is its exact name.
                File checks run from {location.origin}.
              </p>
              <pre>{JSON.stringify(project, null, 2)}</pre>
            </>
          )}
          {panel === 'receipt' && <Receipt project={project} />}
          {panel === 'clear' && (
            <>
              <p>Stop monitoring and delete all saved configuration checks from this browser?</p>
              <div className="actions">
                <button className="secondary" onClick={close}>
                  Cancel
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    setWatch(undefined)
                    save([])
                    select(undefined)
                    update(blank)
                    progress([])
                    close()
                  }}
                >
                  Clear history
                </button>
              </div>
            </>
          )}
          {panel === 'guide' && (
            <div className="guide">
              <h3>Connect your own networks</h3>
              <p>
                Supply Open Agentic Web network URLs ending in the exact published names. Each
                parent folder needs a public agent-manifest.json. Both hosts must allow browser
                access from {location.origin}.
              </p>
              <h3>Check a handoff</h3>
              <p>
                PeerMend checks each front agent, caller policy, direct network references and named
                links in links.json. If the link name is ambiguous, enter the slot yourself.
              </p>
              <h3>Review a correction</h3>
              <p>
                A stale same-origin link can be retested in a local copy after review. Download the
                guarded JSON patch and apply it in your own development workflow.
              </p>
              <h3>Verify the outcome</h3>
              <p>
                For action-level evidence, capture a read on your own authorized caller with the{' '}
                <a href="/peermend.js" download>
                  receipt adapter
                </a>
                . Use Check receipt to compare the result against an independent JSON expectation.
              </p>
              <a href="/?demo">
                Open playground <ArrowRight />
              </a>
            </div>
          )}
          {panel === 'repair' && changes && (
            <>
              <p>
                Replace this single binding in a local copy. Confirm you trust the new target.
                PeerMend will recheck the source and abort if the files have changed.
              </p>
              <pre>{JSON.stringify(makePatch(changes), null, 2)}</pre>
              <div className="actions">
                <button className="secondary" onClick={close}>
                  Cancel
                </button>
                <button className="primary" onClick={() => request(true)}>
                  Review access
                </button>
              </div>
            </>
          )}
          {panel === 'consent' && (
            <>
              <p>
                Allow read-only requests to both destinations from your browser? Each site may see
                the request. No credentials, model calls or actions are required.
              </p>
              <dl>
                <dt>Caller</dt>
                <dd>{project.caller}</dd>
                <dt>Peer</dt>
                <dd>{project.peer}</dd>
                <dt>Files</dt>
                <dd>Manifests, network definitions and caller links</dd>
              </dl>
              <p>
                {preview
                  ? 'Check the reviewed local change. Original files stay untouched.'
                  : 'Save a local report for seven days. Up to 20 checks are retained.'}
              </p>
              <div className="actions">
                <button className="secondary" onClick={close}>
                  Decline
                </button>
                <button className="primary" onClick={run}>
                  Allow and check
                  <ArrowRight />
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  )
}

function Receipt({ project }: { project: Integration }) {
  const [expected, setExpected] = useState(''),
    [raw, setRaw] = useState(''),
    [action, setAction] = useState(''),
    [result, status] = useState('')
  const clear = () => status('')
  function compare() {
    try {
      const observed = JSON.parse(raw)
      if (
        observed.version !== 1 ||
        !observed.requestId ||
        !observed.caller ||
        !observed.peer ||
        observed.effect !== 'read' ||
        observed.status !== 'succeeded'
      )
        throw Error()
      if (
        (project.caller && observed.caller !== project.caller) ||
        (project.peer && observed.peer !== project.peer)
      )
        return status('Origin or network mismatch. Check your active integration.')
      if (observed.action !== action.trim())
        return status('Action mismatch. Check the receipt name.')
      const match = (a: any, b: any): boolean =>
        a !== null && typeof a === 'object'
          ? !!b &&
            typeof b === 'object' &&
            Array.isArray(a) === Array.isArray(b) &&
            Object.keys(a).length === Object.keys(b).length &&
            Object.keys(a).every((k) => Object.hasOwn(b, k) && match(a[k], b[k]))
          : a === b
      status(
        match(JSON.parse(expected), observed.result)
          ? 'Receipt matches your expectation. This is a local comparison, not a new live call.'
          : 'Result mismatch. The observed JSON differs from your expectation.',
      )
    } catch {
      status(
        'Provide valid expected JSON and a successful read receipt with version, caller, peer, action, effect, requestId, status and result.',
      )
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        compare()
      }}
    >
      <p>
        Capture a read on your own staging site with the{' '}
        <a href="/peermend.js" download>
          receipt adapter
        </a>
        . Compare a saved response locally. Nothing is uploaded or saved.
      </p>
      <label>
        Action name
        <input
          className="field"
          value={action}
          onChange={(e) => {
            clear()
            setAction(e.target.value)
          }}
          required
        />
      </label>
      <label>
        Expected result · JSON
        <textarea
          className="field"
          value={expected}
          required
          onChange={(e) => {
            clear()
            setExpected(e.target.value)
          }}
        />
      </label>
      <label>
        Paste receipt · JSON
        <textarea
          className="field"
          value={raw}
          required
          onChange={(e) => {
            clear()
            setRaw(e.target.value)
          }}
        />
      </label>
      <input
        aria-label="Load receipt"
        type="file"
        accept=".json"
        onChange={async (e) => {
          clear()
          const file = e.target.files?.[0]
          if (file && file.size <= 524288) setRaw(await file.text())
          else status('Choose a file up to 512 KB.')
        }}
      />
      {result && (
        <p className="notice" role="status">
          {result}
        </p>
      )}
      <button className="primary wide">Compare receipt</button>
    </form>
  )
}
