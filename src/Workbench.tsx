import { aiLabel, aiOffline } from './environment'
import { Terrain } from './Terrain'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Braces,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  Clock3,
  FileCode2,
  Link2Off,
  LoaderCircle,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  AudioLines,
  Pause,
  Play,
  Workflow,
  Network,
  Server,
  ArrowLeftRight,
  SquareCode,
  TriangleAlert,
  X,
  ShieldCheck,
} from 'lucide-react'
import { askLive, eligible, price, urlFor, type Mode, type Run } from './core'
import { diagnosis, duration, guided, steps } from './presentation'
function Brand({ courier = false }: { courier?: boolean }) {
  return (
    <span className={'brand ' + (courier ? 'blue' : 'orange')}>
      {courier ? (
        <svg width="35" height="32" viewBox="0 0 36 32" aria-hidden="true">
          <g fill="white" transform="translate(1 1) skewX(-12)">
            <path d="M8 7h16v15H8zM25 11h5l5 6v5H25zm2 2v4h5l-3-4z" fillRule="evenodd" />
            <path d="M4 10h11v2H4zM2 14h10v2H2zM5 18h7v2H5z" />
            <g stroke="#3373ed" strokeWidth="1.7">
              <circle cx="14" cy="23" r="3.5" />
              <circle cx="28" cy="23" r="3.5" />
            </g>
          </g>
        </svg>
      ) : (
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
          <g transform="rotate(38 16 16)" fill="white">
            <path
              d="M5 9Q16 2 27 9"
              stroke="white"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
            <path d="M6 12Q16 5 26 12L17 28Q16 30 15 28Z" />
            <g fill="#f56532">
              <circle cx="12" cy="14" r="2.1" />
              <circle cx="20" cy="14" r="1.7" />
              <circle cx="16" cy="20" r="1.8" />
            </g>
          </g>
        </svg>
      )}
    </span>
  )
}
export function Graph({
  demo: run,
  pair,
  busy,
  fullscreen,
  onFull,
  onContract,
}: {
  demo?: Run
  pair?: {
    caller: string
    peer: string
    link: string
    status: string
    pass: boolean
    idle: boolean
  }
  busy: boolean
  fullscreen?: boolean
  onFull: () => void
  onContract: () => void
}) {
  const [zoom, setZoom] = useState(1)
  const [paused, pause] = useState(
    () =>
      document.documentElement.dataset.motion === 'off' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const ok = pair ? pair.pass : run?.verdict === 'Passed',
    missing = run?.verdict === 'Missing network'
  const issue = pair
    ? pair.status
    : run?.verdict === 'Amount mismatch'
      ? 'Wrong amount'
      : missing
        ? 'Network missing'
        : run?.verdict
  return (
    <section
      className={'card graph ' + (fullscreen ? 'fullGraph ' : '') + (paused ? 'paused ' : '')}
    >
      <Terrain scope={fullscreen ? 'focus' : 'flow'} />
      <div className="bar">
        <Workflow />
        <h2>Agent handoff</h2>
        <button
          className="icon motion"
          title={paused ? 'Resume motion' : 'Pause motion'}
          aria-label={paused ? 'Resume motion' : 'Pause motion'}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button
          className="icon"
          title={fullscreen ? 'Exit full screen' : 'Expand diagram'}
          aria-label="Expand diagram"
          onClick={onFull}
        >
          {fullscreen ? <X /> : <Maximize2 />}
        </button>
      </div>
      <div className="canvas">
        <div
          className={
            'scene ' + (busy ? 'processing' : pair?.idle ? 'standby' : ok ? 'success' : '')
          }
          style={{ transform: 'scale(' + zoom + ')' }}
        >
          <div className="node">
            {pair ? (
              <span className="brand callerGlyph">
                <Network />
              </span>
            ) : (
              <Brand />
            )}
            <div>
              <strong>{pair?.caller ?? 'PizzaHub'}</strong>
              <span>{pair?.caller === 'Caller agent' ? 'Source network' : 'Caller agent'}</span>
            </div>
            <i />
          </div>
          <div className="connection">
            <div className="wire">
              <i />
              <i />
            </div>
            <span className="wireLabel">{pair?.link ?? 'delivery'}</span>
            <span className="fault">
              {busy ? (
                <LoaderCircle className="spin" />
              ) : pair?.idle ? (
                <ArrowLeftRight />
              ) : ok ? (
                <Check />
              ) : missing ? (
                <Link2Off />
              ) : (
                <TriangleAlert />
              )}
            </span>
            <span className="wireResult">
              {busy ? 'Running test' : ok && !pair ? 'Verified' : issue}
            </span>
          </div>
          <div className="node peer">
            <i />
            {pair ? (
              <span className="brand peerGlyph">
                <Server />
              </span>
            ) : (
              <Brand courier />
            )}
            <div>
              <strong>{pair?.peer ?? 'QuickDelivery'}</strong>
              <span>{pair?.peer === 'Peer agent' ? 'Target network' : 'Peer agent'}</span>
            </div>
          </div>
        </div>
        <div className="zoom">
          <button
            aria-label="Zoom out"
            disabled={zoom <= 0.8}
            onClick={() => setZoom((z) => z - 0.1)}
          >
            <Minus />
          </button>
          <button aria-label="Reset zoom" title="Reset zoom" onClick={() => setZoom(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button
            aria-label="Zoom in"
            disabled={zoom >= 1.19}
            onClick={() => setZoom((z) => z + 0.1)}
          >
            <Plus />
          </button>
        </div>
        <button className="contract" onClick={onContract}>
          <Braces />
          {pair ? 'Connection details' : 'View contract'}
        </button>
      </div>
    </section>
  )
}
export function Diff({ peer, full = false }: { peer: string; full?: boolean }) {
  return (
    <div className="diff">
      <div>
        <FileCode2 />
        links.json<span>+1</span>
        <span>−1</span>
      </div>
      {(['before', 'candidate'] as const).map((v, i) => (
        <code key={v}>
          <b>{i ? '+' : '−'}</b>
          <span>"delivery": "{full ? urlFor(peer, v) : '…/' + (i ? 'quote_v2' : 'quote_v1')}"</span>
        </code>
      ))}
    </div>
  )
}
export function Trace({ run, busy }: { run: Run; busy: boolean }) {
  const [tab, setTab] = useState(0),
    [show, setShow] = useState<string | null>(null)
  const missing = run.verdict === 'Missing network'
  const info = {
    caller: run.caller + ' · shop / dispatch',
    access: run.peer + ' · read only',
    manifest: 'Published networks · ' + (run.advertised?.join(', ') || 'No version observed'),
    resolve: urlFor(run.peer, run.variant),
    receipt: run.receipt ? JSON.stringify(run.receipt) : 'This step requires a resolved network.',
    assert: 'Expected a single successful INR receipt for 4,900 paise.',
  }
  return (
    <section className="card trace">
      <div className="bar tabs">
        {['Execution trace', 'Receipt', 'Raw JSON'].map((v, i) => (
          <button key={i} className={tab === i ? 'selected' : ''} onClick={() => setTab(i)}>
            {v}
          </button>
        ))}
        <span className="time">
          <Clock3 />
          {busy ? 'Running' : duration(run.duration)}
        </span>
      </div>
      {tab === 0 ? (
        <div className="steps">
          {steps(run).map((s) => {
            const state = busy ? 'skipped' : s.status
            return (
              <div className={'step ' + state} key={s.id}>
                <button
                  onClick={() => setShow(show === s.id ? null : s.id)}
                  aria-expanded={show === s.id}
                >
                  <span className="circle">
                    {state === 'done' ? <Check /> : state === 'error' ? <X /> : <CircleDashed />}
                  </span>
                  <span className="stepName">{s.label}</span>
                  <span className="detail">{s.detail}</span>
                  <span className="waterfall" aria-hidden="true">
                    {state !== 'skipped' && run.events[s.id] != null && (
                      <i style={{ left: s.start + '%', width: s.width + '%' }} />
                    )}
                  </span>
                  <span className="duration">{state === 'skipped' ? '—' : s.time}</span>
                  {show === s.id ? <ChevronDown /> : <ChevronRight />}
                </button>
                {state === 'error' && (
                  <div className="err">
                    {missing ? 'No published network named “quote_v1”' : diagnosis(run)[0]}
                  </div>
                )}
                {show === s.id && <p className="explain">{info[s.id]}</p>}
              </div>
            )
          })}
        </div>
      ) : tab === 1 && !run.receipt ? (
        <div className="empty">
          <SquareCode />
          <h3>No receipt recorded</h3>
          <p>{diagnosis(run)[0]}. A completed handoff is required.</p>
        </div>
      ) : (
        <pre>{JSON.stringify(tab === 1 ? run.receipt : run, null, 2)}</pre>
      )}
    </section>
  )
}
export function Assistant({
  run,
  mode,
  review,
  configure,
  next,
  busy,
  original,
}: {
  run: Run
  mode: Mode
  review: () => void
  configure: () => void
  next: () => void
  busy: boolean
  original?: Run
}) {
  const [heading, body] = diagnosis(run)
  const [messages, chat] = useState<string[]>([]),
    [query, edit] = useState(''),
    [thinking, think] = useState(false)
  const feed = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (messages.length)
      feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: 'smooth' })
  }, [messages])
  async function ask(q: string) {
    if (!q.trim() || thinking || busy) return
    edit('')
    chat((x) => [...x, q])
    think(true)
    try {
      const reply =
        mode === 'live'
          ? await askLive(q, run)
          : guided(q, run).replaceAll(String.fromCharCode(96), '')
      chat((x) => [...x, reply || 'No response. Please try again.'])
    } catch {
      chat((x) => [...x, aiOffline])
    } finally {
      think(false)
    }
  }
  return (
    <aside className="card assistant">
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
      <div className="feed" ref={feed}>
        <div className="analysisText">
          <h3>{busy ? 'Checking the handoff…' : heading}</h3>
          <p>
            {busy
              ? 'Reading the published agent network and comparing its response with your contract.'
              : body.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}
          </p>
        </div>
        {!busy &&
          (eligible(run) ? (
            <>
              <div className="suggestion">Suggested repair</div>
              <Diff peer={run.peer} />
              <button className="primary wide" onClick={review}>
                Review repair
                <ArrowRight />
              </button>
              <p className="note">
                <ShieldCheck />
                Sandbox only. No live changes.
              </p>
            </>
          ) : (
            <>
              {run.receipt && (
                <div className="resultBox">
                  <span>
                    Expected <b>₹49.00</b>
                  </span>
                  <span>
                    Received <b>{price(run.receipt.feeMinor)}</b>
                  </span>
                </div>
              )}
              {original && (
                <div className="comparison">
                  <div>
                    <X /> Before <code>quote_v1</code>
                    <b>{original.verdict}</b>
                  </div>
                  <div>
                    <Check /> After <code>quote_v2</code>
                    <b>{run.verdict}</b>
                  </div>
                </div>
              )}
              <button className="secondary wide" onClick={next}>
                <RotateCcw />
                {run.verdict === 'Passed' ? 'Test wrong amount' : 'Test original link'}
              </button>
            </>
          ))}
        {messages.map((m, i) => (
          <p key={i} className={'msg ' + (i % 2 ? 'reply' : 'question')}>
            {m}
          </p>
        ))}
        {thinking && <span className="muted">Reading evidence…</span>}
      </div>
      <div className="ask">
        <div className="prompts">
          {[
            'Why did this ' + (run.verdict === 'Passed' ? 'pass' : 'fail') + '?',
            eligible(run) ? 'Is it safe?' : 'Expected amount?',
          ].map((t) => (
            <button key={t} onClick={() => ask(t)} disabled={busy || thinking}>
              {t}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            ask(query)
          }}
        >
          <input
            data-agent-check="input"
            aria-label="Ask Mend"
            placeholder="Ask about this run…"
            maxLength={800}
            value={query}
            onChange={(e) => edit(e.target.value)}
          />
          <button
            className="send"
            data-agent-check="send"
            disabled={!query.trim() || busy || thinking}
            aria-label="Send question"
          >
            <ArrowUp />
          </button>
        </form>
      </div>
    </aside>
  )
}
