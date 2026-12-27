import { useState } from 'react'
import { ArrowRight, CheckCircle2, Play, RotateCcw } from 'lucide-react'
import { testPair, type Report, networkName } from './pair'

const samples = [
  ['Publishing', 'newsroom', 'translation', 'localize'],
  ['Retail', 'storefront', 'stock', 'availability'],
  ['Travel', 'itinerary', 'timetable', 'departures'],
]
const faults = [
  'Stale link',
  'Denied origin',
  'Missing front agent',
  'Different destination host',
  'Healthy connection',
]
export function Lab() {
  const [sample, pick] = useState(0),
    [fault, inject] = useState(0),
    [before, setBefore] = useState<Report>(),
    [after, setAfter] = useState<Report>(),
    [busy, wait] = useState(false)
  const [name, from, to, slot] = samples[sample]
  const caller = 'https://' + from + '.example/' + from,
    peer = 'https://' + to + '.example/' + to
  function reset() {
    setBefore(undefined)
    setAfter(undefined)
  }
  async function check(preview = false) {
    wait(true)
    const files: Record<string, unknown> = {}
    for (const url of [caller, peer]) {
      const local = url === caller
      const network = networkName(url)
      files[new URL('agent-manifest.json', url).href] = {
        networks: [{ name: network, front_man: 'front', hocon: 'network.json' }],
        peer_policy: {
          mode: 'closed',
          deny_origins: local && fault === 1 ? [new URL(peer).origin] : [],
        },
        allowed_peers: local ? [new URL(peer).origin] : [],
      }
      files[new URL('network.json', url).href] = {
        tools: !local && fault === 2 ? [] : [{ name: 'front', tools: local ? [slot] : [] }],
      }
    }
    files[new URL('links.json', caller).href] = {
      networks: {
        [from]: {
          [slot]: fault === 0 ? peer + '_v1' : fault === 3 ? 'https://other.example/' + to : peer,
        },
      },
    }
    try {
      const result = await testPair(
        { caller, peer, name, slot },
        preview ? before?.change : undefined,
        undefined,
        async (u) => structuredClone(files[u.href]),
      )
      if (preview) setAfter(result)
      else {
        setBefore(result)
        setAfter(undefined)
      }
    } finally {
      wait(false)
    }
  }
  return (
    <div className="pmLab">
      <p>
        Choose a fault to see what the connection checker detects. These files are generated in
        memory. No network calls or workspace history.
      </p>
      <label>
        Scenario
        <select
          disabled={busy}
          value={sample}
          onChange={(e) => {
            reset()
            pick(+e.target.value)
          }}
        >
          {samples.map(([label], i) => (
            <option key={label} value={i}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Condition
        <select
          disabled={busy}
          value={fault}
          onChange={(e) => {
            reset()
            inject(+e.target.value)
          }}
        >
          {faults.map((label, i) => (
            <option key={label} value={i}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="labPath">
        {from}
        <ArrowRight />
        {to}
      </div>
      <div className="controls">
        <button disabled={busy} className="primary" onClick={() => check()}>
          <Play />
          Run scenario
        </button>
        <button
          disabled={busy}
          className="secondary"
          onClick={() => {
            reset()
            pick(0)
            inject(0)
          }}
        >
          <RotateCcw />
          Reset
        </button>
      </div>
      {before && (
        <div aria-live="polite" className="labOutcome">
          <h3>{before.verdict}</h3>
          <p>{before.summary}</p>
          <ol>
            {before.steps.map((step) => (
              <li key={step.label}>
                {step.label} · {step.status}
              </li>
            ))}
          </ol>
          {before.change && (
            <>
              <pre>
                − {before.change.before}
                {'\n'}+ {before.change.after}
              </pre>
              {!after && (
                <button className="primary" disabled={busy} onClick={() => check(true)}>
                  Approve local preview <ArrowRight />
                </button>
              )}
            </>
          )}
          {after && (
            <div className="notice">
              <CheckCircle2 />
              {after.verdict} · {after.summary}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
