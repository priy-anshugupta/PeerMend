import { hosted, aiOffline } from './environment'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Menu,
  X,
  Pause,
  Play,
  Network,
  Activity,
  ScanLine,
  Wrench,
  Plus,
  ArrowUp,
  ShieldCheck,
  Fingerprint,
  Boxes,
} from 'lucide-react'

const steps = [
  [
    'Connect',
    'Register your agents',
    'Add the public network URLs that make up a handoff. Inspect the manifest and front agent on each side before you run a check.',
    'agents',
    'Agent registry',
  ],
  [
    'Test',
    'Trace one request path',
    'Compare the caller’s published destination with the peer you expect. See where discovery, policy or link resolution fails and how long each step took.',
    'workbench',
    'Workbench',
  ],
  [
    'Monitor',
    'Catch a regression',
    'Repeat read-only checks while your workspace is open. Follow the timing history and see which connections changed since the previous run.',
    'monitoring',
    'Monitoring',
  ],
  [
    'Repair',
    'Review the smallest fix',
    'Inspect the proposed change to a broken link. Test it on a local copy, then export a guarded patch for your team to deploy.',
    'repairs',
    'Repair center',
  ],
]
const questions = [
  [
    'Which agents can I connect?',
    'PeerMend reads Open Agentic Web networks with public HTTPS manifests and JSON network definitions. Both publishers must allow your browser to read those files.',
  ],
  [
    'Does a passing check prove an action succeeded?',
    'A passing check confirms the published link. To verify a result, capture a read with the receipt adapter on your staging site, then compare the receipt with an independent expectation in the workbench.',
  ],
  [
    'Can PeerMend change my live agents?',
    'Checks are read-only. Link repairs run on a local copy after your approval. Your team controls deployment.',
  ],
  [
    'Where does my data go?',
    hosted
      ? 'Reports stay in this browser for up to seven days. Asking the AI assistant sends your question and selected evidence to Cloudflare. Guided checks use no model.'
      : 'Reports live in this browser for up to seven days. Checks contact only the approved hosts. Optional AI runs through Ollama on this machine and requires no cloud key.',
  ],
]
export function Brand() {
  return (
    <a className="pmBrand" href="/">
      <img src="/symbol.svg" alt="" width="36" height="36" />
      PeerMend
    </a>
  )
}
function Ask() {
  const [question, edit] = useState(''),
    [result, set] = useState(''),
    [busy, wait] = useState(false)
  async function ask() {
    if (!question.trim() || busy) return
    wait(true)
    try {
      const { askNetwork } = await import('./core')
      const context = {
        scope:
          'PeerMend product guide. Register HTTPS networks, test manifest and link consistency, monitor in this tab, preview a guarded link patch and compare receipts in Workbench. Playground is isolated.',
        state: 'No active case',
      }
      set(
        await askNetwork(question, {
          read_case: context,
          read_verdict: { state: 'No active run' },
          read_evidence: [],
          list_candidates: [],
          preview_candidate: { available: false },
          compare_release: { available: false },
        }),
      )
    } catch {
      set(aiOffline)
    } finally {
      wait(false)
    }
  }
  return (
    <form
      className="pmAsk"
      onSubmit={(e) => {
        e.preventDefault()
        ask()
      }}
    >
      <input
        data-agent-check="input"
        aria-label="Ask PeerMend"
        placeholder={hosted ? 'Ask PeerMend via Cloudflare AI…' : 'Ask PeerMend using local AI…'}
        value={question}
        maxLength={600}
        onChange={(e) => edit(e.target.value)}
      />
      <button
        data-agent-check="send"
        aria-label="Send question"
        disabled={!question.trim() || busy}
      >
        <ArrowUp />
      </button>
      {(busy || result) && <p role="status">{busy ? 'Reviewing your question…' : result}</p>}
    </form>
  )
}
export function Home() {
  const [menu, toggle] = useState(false),
    [step, select] = useState(0)
  const [paused, pause] = useState(
    () =>
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motion === 'off',
  )
  const film = useRef<HTMLVideoElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menu) return
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      toggle(false)
      menuButton.current?.focus()
    }
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('.pmTop')) toggle(false)
    }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', dismiss)
      document.removeEventListener('pointerdown', outside)
    }
  }, [menu])
  useEffect(() => {
    document.title = 'PeerMend · Debug the handoffs between agents'
  }, [])
  useEffect(() => {
    if (paused) film.current?.pause()
    else film.current?.play().catch(() => pause(true))
  }, [paused])
  const jump = (id: string) => {
    toggle(false)
    document.getElementById(id)?.scrollIntoView({ behavior: paused ? 'instant' : 'smooth' })
  }
  return (
    <div className="pmHome">
      <div
        className="pmTop pmLimit"
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
            toggle(false)
        }}
      >
        <Brand />
        <div className={'pmLinks ' + (menu ? 'isOpen' : '')}>
          <button onClick={() => jump('platform')}>Platform</button>
          <button onClick={() => jump('process')}>How it works</button>
          <a href="/?demo">Playground</a>
          <a href="#/docs">
            Docs <ArrowUpRight />
          </a>
        </div>
        <a className="pmBlack" href="#/dashboard">
          Open dashboard <ArrowUpRight />
        </a>
        <button
          ref={menuButton}
          className="pmMenu"
          aria-label="Toggle navigation"
          aria-expanded={menu}
          onClick={() => toggle(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
      <div className="pmHero pmLimit">
        <div className="pmIntro">
          <div className="pmKicker">
            <span /> Open Agentic Web
          </div>
          <h1>
            Debug the space
            <br />
            between <em>agents</em>
            <i>.</i>
          </h1>
          <p>
            Connect your AI agents, trace broken handoffs, and test a fix before it reaches
            production.
          </p>
          <div className="pmButtons">
            <a className="pmOrange" href="#/workbench">
              Start testing <ArrowRight />
            </a>
            <a href="/?demo">
              <Play />
              Try playground
            </a>
          </div>
        </div>
        <div className="pmArt">
          <video
            ref={film}
            muted
            loop
            playsInline
            preload="none"
            poster="/art/orbit.webp"
            aria-hidden="true"
          >
            <source media="(max-width: 740px)" src="/art/orbit-small.mp4" type="video/mp4" />
            <source src="/art/orbit.mp4" type="video/mp4" />
          </video>
          <Plus />
          <Plus />
          <Plus />
          <Plus />
          <span>FIG. 01 &nbsp; / &nbsp; AGENT LINK</span>
          <button
            aria-label={paused ? 'Play animation' : 'Pause animation'}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        </div>
      </div>
      <div className="pmBelt" id="platform">
        <div className="pmLimit">
          {[Network, ScanLine, Activity, Wrench].map((Icon, i) => (
            <button
              key={i}
              onClick={() => {
                select(i)
                jump('process')
              }}
            >
              <Icon />
              <span>
                {steps[i][0]}
                <small>
                  {
                    [
                      'Agent registry',
                      'Connection checks',
                      'Health & latency',
                      'Verified previews',
                    ][i]
                  }
                </small>
              </span>
              <ArrowUpRight />
            </button>
          ))}
        </div>
      </div>
      <div className="pmLimit pmSection" id="process">
        <div className="pmKicker">
          <span /> How it works
        </div>
        <h2>
          From a broken link
          <br />
          to a reviewed <em>repair.</em>
        </h2>
        <div className="pmWorkflow">
          <div className="pmSequence">
            {steps.map(([name, title, body, href, label], i) => (
              <div className={step === i ? 'active' : ''} key={name}>
                <button aria-expanded={step === i} onClick={() => select(i)}>
                  <small>0{i + 1}</small>
                  {title}
                  <Plus />
                </button>
                {step === i && (
                  <div>
                    <p>{body}</p>
                    <a href={'#/' + href}>
                      {label} <ArrowRight />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className={'pmPhoto pmScene' + step}>
            <div>
              0{step + 1} &nbsp; / &nbsp; {steps[step][0]}
            </div>
            <strong key={step}>
              {steps[step][0]}
              <i>.</i>
            </strong>
          </div>
        </div>
      </div>
      <div className="pmDev">
        <div className="pmLimit pmSection">
          <div className="pmKicker">
            <span /> Developer tools
          </div>
          <h2>
            See what actually <em>ran.</em>
          </h2>
          <div className="pmFeatures">
            <div>
              <Fingerprint />
              <h3>Action receipts</h3>
              <p>
                Capture an authorized read on your own site. Compare only the result fields you
                choose to keep.
              </p>
              <a href="/peermend.js" download>
                Download adapter <ArrowRight />
              </a>
            </div>
            <div>
              <Boxes />
              <h3>Assisted diagnosis</h3>
              <p>
                Ask the assistant to explain evidence from the first failed check. Keep the final
                decision in your hands.
              </p>
              <a href="#/diagnosis">
                Open diagnosis <ArrowRight />
              </a>
            </div>
            <div>
              <ShieldCheck />
              <h3>Approval controls</h3>
              <p>
                Review each destination before contact. Check for drift before exporting a patch
                that tests the old value first.
              </p>
              <a href="#/docs">
                <BookOpen /> Read the docs
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="pmLimit pmSection pmFAQ">
        <div>
          <div className="pmKicker">
            <span /> FAQ
          </div>
          <h2>
            Good to <em>know.</em>
          </h2>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus />
              </summary>
              <p>{a}</p>
            </details>
          ))}
          <Ask />
        </div>
      </div>
      <div className="pmFinish">
        <div className="pmLimit">
          <h2>
            Check your first <em>handoff.</em>
          </h2>
          <a href="#/workbench" className="pmOrange">
            Open workbench <ArrowRight />
          </a>
        </div>
      </div>
      <div className="pmLimit pmFoot">
        <Brand />
        <a href="#/docs">Documentation</a>
        <a href="/?demo">Playground</a>
        <button onClick={() => window.scrollTo(0, 0)}>
          Back to top <ArrowUp />
        </button>
      </div>
    </div>
  )
}
