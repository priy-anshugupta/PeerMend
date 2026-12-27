import { price, type Run, type Stage, type Verdict } from './core'
export function diagnosis(run: Run): [string, string] {
  const records: Record<Verdict, [string, string]> = {
    'Missing network': [
      'Network name mismatch',
      run.advertised?.includes('quote_v2')
        ? 'PizzaHub requests `quote_v1`, but QuickDelivery only publishes `quote_v2`. Update the delivery link in the caller’s configuration.'
        : 'The requested network is absent. Ask the courier to confirm a replacement before editing the link.',
    ],
    Passed: [
      run.verified ? 'Repair verified in sandbox' : 'Quote verified',
      'QuickDelivery returned a matching receipt for Zone A. The fee is `₹49.00`. Your original site is unchanged.',
    ],
    'Amount mismatch': [
      'Receipt does not match',
      'The action succeeded, but returned ' +
        price(run.receipt?.feeMinor) +
        ' instead of ₹49.00 for Zone A. Confirm units with the courier. Keep the expected price unchanged.',
    ],
    Declined: [
      'Permission declined',
      'The caller did not contact the courier. Run the test again when you’re ready to allow the read.',
    ],
    Cancelled: [
      'Run cancelled',
      'The isolated caller was closed. No result from this attempt can verify a repair.',
    ],
    'No receipt': [
      'No quote received',
      'The agent never produced a matching receipt. Check the action and retry in a new test.',
    ],
    'Unavailable action': [
      'Action unavailable',
      'Check whether the courier shares quote_fee with the caller origin. Keep access restricted to the intended site.',
    ],
    'Unreadable resource': [
      'Resource unreadable',
      'Check the courier host, network panel and CORS settings. The browser did not provide enough evidence to identify a specific cause.',
    ],
    'Invalid artifact': [
      'Files changed or invalid',
      'The configuration could not be verified. Run the original test and review the current binding.',
    ],
    Blocked: [
      'Read blocked',
      'The action did not match the single approved Zone A read. No repair was applied.',
    ],
    'Unknown outcome': [
      'Outcome unknown',
      'An error or timeout interrupted the request. Check the run evidence before trying again.',
    ],
    'Model unavailable': [
      'Live inference unavailable',
      'Check the assistant settings. You can switch to scripted mode in settings.',
    ],
  }
  return records[run.verdict]
}
export const failed = (r: Run) =>
  ['Missing network', 'Amount mismatch', 'Invalid artifact', 'Unavailable action', 'Blocked'].includes(
    r.verdict,
  )
export const stateText = (r: Run) =>
  failed(r)
    ? 'Failed'
    : r.verdict === 'Passed'
      ? 'Passed'
      : r.verdict === 'Declined' || r.verdict === 'Cancelled'
        ? r.verdict
        : 'Inconclusive'
export const duration = (ms: number) => (ms >= 1000 ? (ms / 1000).toFixed(2) + ' s' : ms + ' ms')
export const stages: Stage[] = ['caller', 'access', 'manifest', 'resolve', 'receipt', 'assert']
export function steps(r: Run) {
  const failedStage: Stage | undefined =
    r.verdict === 'Missing network'
      ? 'resolve'
      : r.verdict === 'Passed'
        ? undefined
        : r.verdict === 'Declined'
          ? 'access'
          : r.verdict === 'Amount mismatch'
            ? 'assert'
            : r.events.resolve != null
              ? 'receipt'
              : r.events.access != null
                ? 'manifest'
                : 'caller'
  const labels: Record<Stage, string> = {
    caller: 'Initialize caller',
    access: 'Authorize peer access',
    manifest: 'Load peer manifest',
    resolve: 'Resolve network',
    receipt: 'Request delivery quote',
    assert: 'Verify receipt',
  }
  const details: Record<Stage, string> = {
    caller: 'PizzaHub',
    access: 'QuickDelivery',
    manifest: 'agent-manifest.json',
    resolve: r.variant === 'before' ? 'quote_v1' : 'quote_v2',
    receipt: 'quote_fee',
    assert: price(r.receipt?.feeMinor),
  }
  return stages.map((id, i) => {
    const status = id === failedStage ? 'error' : r.events[id] != null ? 'done' : 'skipped'
    const begin = r.events[stages[i - 1]] ?? 0
    const end = r.events[id] ?? begin
    const percent = (ms: number) => (ms / Math.max(1, r.duration)) * 100
    return {
      id,
      start: percent(begin),
      width: Math.max(2, percent(end - begin)),
      label: labels[id],
      status,
      detail: details[id],
      time:
        r.events[id] != null
          ? duration(Math.max(0, r.events[id]! - (r.events[stages[i - 1]] ?? 0)))
          : '—',
    }
  })
}
export function guided(q: string, r: Run) {
  if (/how|fix|repair|patch|change|upgrade/i.test(q) && r.verdict === 'Missing network')
    return 'Review the delivery entry in links.json. The approved migration replaces quote_v1 with quote_v2. Try it in a fresh sandbox and check the receipt for ₹49.00 before exporting.'
  if (/cost|price|receipt|amount|expect|zone/i.test(q))
    return (
      'The contract expects 4,900 paise (₹49.00) for Zone A. ' +
      (r.receipt
        ? 'This receipt returned ' + price(r.receipt.feeMinor) + '.'
        : 'This run has no receipt.')
    )
  if (/test|run |history/i.test(q))
    return 'Use Run test to reproduce this case. Open its arrow menu to try a different link or the wrong-amount control. Saved results appear in Run history.'
  if (/consent|safe|privacy|access/i.test(q))
    return 'The test uses a single synthetic quote read. You approve contact first. No order is placed and no website is edited.'
  if (/why|what|fail|explain|diagnos|summar|error|reason|cause/i.test(q)) return diagnosis(r)[1]
  return 'In guided mode I can explain this trace, the expected receipt, the repair or consent. For free-form questions, enable AI in settings.'
}
export function download(name: string, value: unknown) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }))
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
