// Local by default. No model keys, cloud fallbacks or implicit hosting.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base = process.env.BASE_URL || 'http://127.0.0.1:5173'
const remote = base === 'https://peermend.priy-anshugupta.workers.dev'
assert(remote || base === 'http://127.0.0.1:5173')
const live = process.argv.includes('--live')
const rounds = Number(process.env.ROUNDS || 1)
assert(Number.isInteger(rounds) && rounds >= 1 && rounds <= 20)
if (live && remote)
  assert.equal(process.env.PM_WORKERS_FREE, 'confirmed', 'Confirm Workers Free first')
const endpoint = remote ? '/api/hosted' : '/api/local'
const { peer } = await (await fetch(base + '/api/config')).json()
assert.equal(
  peer,
  remote ? 'https://peermend-peer.priy-anshugupta.workers.dev' : 'http://127.0.0.1:5174',
)
if (live) {
  const status = await (await fetch(base + endpoint + '/status')).json()
  assert(status.ready)
  console.log('Model', status.model)
}
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const calls = []
const times = []
let healthy = 0
page.setDefaultTimeout(165000)
await page.route('**/*', async (route) => {
  const req = route.request(),
    url = new URL(req.url())
  if (![base, peer].includes(url.origin)) return route.abort()
  if (
    req.method() === 'POST' &&
    url.pathname !== (live ? endpoint + '/v1/chat/completions' : '/lab/script/v1/chat/completions')
  )
    return route.abort()
  await route.continue()
})
page.on('response', (r) => {
  if (r.url().includes('chat/completions')) calls.push(r.status())
})
const click = (name) =>
  page.getByRole('button', { name, exact: true }).first().click({ timeout: 15000 })
async function run(variant) {
  const start = calls.length
  if (variant === 'review') {
    await click('Review repair')
    await click('Try in sandbox')
  } else {
    await click('Choose test')
    await click(variant)
  }
  await click('Allow and run')
  await page
    .getByRole('button', { name: 'Cancel', exact: true })
    .first()
    .waitFor({ state: 'hidden' })
  await page
    .locator('.subtitle .example')
    .getByText(live ? /live/i : /scripted/i)
    .waitFor({ timeout: 165000 })
  await click('Raw JSON')
  const report = JSON.parse(await page.locator('pre').innerText())
  console.log(
    JSON.stringify({
      variant,
      mode: report.mode,
      verdict: report.verdict,
      verified: report.verified,
      ms: report.duration,
      fee: report.receipt?.feeMinor,
      calls: calls.slice(start),
    }),
  )
  assert.equal(report.mode, live ? 'live' : 'scripted')
  assert(
    calls.length > start && calls.slice(start).every((n) => n === 200),
    'Missing model response or provider error',
  )
  if (variant === 'Original link') assert.equal(report.verdict, 'Missing network')
  else if (variant === 'Wrong amount') assert.equal(report.verdict, 'Amount mismatch')
  else {
    times.push(report.duration)
    if (variant === 'review') assert(report.verified && report.parent)
    if (report.verdict === 'Passed' && report.receipt?.feeMinor === 4900) healthy++
  }
}
try {
  await page.goto(base + '/?demo')
  if (live) {
    await click('Settings')
    await page
      .getByText(remote ? 'Cloudflare Workers AI' : 'Local AI · Qwen 3', { exact: true })
      .click()
    await click('Save settings')
  }
  await run('Original link')
  await run('review')
  await run('Wrong amount')
  for (let i = 1; i < rounds; i++) {
    if (remote && live) await new Promise((resolve) => setTimeout(resolve, 17000))
    await run('Repaired link')
  }
  console.log({
    healthy,
    rounds,
    p95: times.sort((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1],
  })
  assert(healthy / rounds >= 0.9)
} finally {
  await browser.close()
}
