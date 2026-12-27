import { useState } from 'react'
import type { Report } from './pair'
import { Download } from 'lucide-react'
import { duration } from './presentation'
const elapsed = (r: Report) => r.steps.reduce((v, x) => v + x.ms, 0)
function textReport(r: Report, prior?: Report) {
  const lines = [
    'PeerMend connection report',
    r.project.name,
    new Date(r.at).toISOString(),
    r.preview ? 'Local preview only' : 'Published configuration',
    'No business action was executed.',
    '',
    'Caller  ' + r.project.caller,
    'Peer  ' + r.project.peer,
    'Link  ' + (r.project.slot || 'Automatic selection'),
    '',
    'Result  ' + r.verdict,
    r.summary,
    'Total  ' + elapsed(r) + ' ms',
    '',
    ...r.steps.map((step, i) =>
      [i + 1, step.label, step.status, step.ms + ' ms', step.detail].join('  |  '),
    ),
  ]
  if (prior)
    lines.push(
      '',
      'Previous published check',
      new Date(prior.at).toISOString(),
      prior.verdict,
      prior.summary,
    )
  if (r.change)
    lines.push(
      '',
      'Proposed binding',
      r.change.path,
      '- ' + r.change.before,
      '+ ' + r.change.after,
      'The original file remains unchanged.',
    )
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }),
  )
  link.download = 'peermend-' + r.id + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
export function Evidence({ report, prior }: { report: Report; prior?: Report }) {
  return (
    <div className="pmEvidence">
      {prior && (
        <div className="pmCompare">
          {[prior, report].map((r, i) => (
            <div key={r.id}>
              <small>
                {i ? (r.preview ? 'Local preview' : 'Selected check') : 'Previous published check'}
              </small>
              <b>{r.verdict}</b>
              <span>{duration(elapsed(r))}</span>
            </div>
          ))}
        </div>
      )}
      <button className="secondary wide" onClick={() => textReport(report, prior)}>
        <Download />
        Download text report
      </button>
    </div>
  )
}
export function Baseline({ history }: { history: Report[] }) {
  const [id, choose] = useState('')
  const latest = history[0]
  const passes = history.slice(1).filter((r) => r.ok)
  const base = passes.find((r) => r.id === id) ?? passes[0]
  const count = history.filter((r) => r.ok).length
  const delta = base ? elapsed(latest) - elapsed(base) : 0
  return (
    <div className="card pmArticle pmBelow">
      <h3>Published reliability</h3>
      <p>
        {count} of {history.length} retained checks matched ·{' '}
        {Math.round((100 * count) / history.length)}% pass rate
      </p>
      {base ? (
        <>
          <label>
            Compare the latest check with a passing baseline
            <select className="field" value={base.id} onChange={(e) => choose(e.target.value)}>
              {passes.map((r) => (
                <option key={r.id} value={r.id}>
                  {new Date(r.at).toLocaleString()} · {elapsed(r)} ms
                </option>
              ))}
            </select>
          </label>
          <div className="notice" role="status">
            {latest.ok ? 'Still passing' : 'Regression detected'} · {latest.verdict} ·{' '}
            {delta > 0 ? '+' : ''}
            {delta} ms from baseline
          </div>
        </>
      ) : (
        <p>
          A baseline becomes available after a successful check and a later run on the same
          connection.
        </p>
      )}
    </div>
  )
}
