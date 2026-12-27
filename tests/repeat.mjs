// Rehearse the four PRD cases in fresh local browser contexts, with external requests blocked.
import { chromium, firefox, webkit } from 'playwright-core'
import { strict as assert } from 'node:assert'
const base = process.env.BASE_URL || 'http://127.0.0.1:5173'
const { peer } = await (await fetch(base + '/api/config')).json()
for (const url of [base, peer]) assert.match(url, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/)
const name = process.env.BROWSER || 'chrome'
const browser = await (name === 'webkit'
  ? webkit.launch()
  : name === 'firefox'
    ? firefox.launch()
    : chromium.launch({ channel: name }))
console.log(name, browser.version())
const rounds = Number(process.env.ROUNDS || 20)
const durations = []
async function run([label, expected]) {
  const page = await browser.newPage()
  try {
    let requests = 0
    const leaks = []
    page.setDefaultTimeout(30000)
    page.on('pageerror', (e) => console.error(e.message))
    await page.route('**/*', (route) => {
      const origin = new URL(route.request().url()).origin
      if (origin === peer) requests++
      if (![base, peer].includes(origin)) {
        leaks.push(origin)
        return route.abort()
      }
      return route.continue()
    })
    const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
    await page.goto(base + '/?demo')
    assert.equal(requests, 0)
    await click('Choose test')
    await click(label)
    assert.equal(requests, 0)
    await click(expected === 'Declined' ? 'Decline' : 'Allow and run')
    await page
      .locator('.subtitle .example')
      .getByText(/scripted/)
      .waitFor()
    await click('Raw JSON')
    const report = JSON.parse(await page.locator('pre').innerText())
    assert.equal(report.verdict, expected, JSON.stringify(report))
    if (rounds === 1) console.log(label, report.verdict, report.duration)
    assert.equal(requests === 0, expected === 'Declined')
    assert.deepEqual(leaks, [])
    if (expected !== 'Declined') durations.push(report.duration)
  } finally {
    await page.close()
  }
}
try {
  for (let i = 0; i < rounds; i++) {
    for (const scenario of [
      ['Original link', 'Missing network'],
      ['Repaired link', 'Passed'],
      ['Wrong amount', 'Amount mismatch'],
      ['Original link', 'Declined'],
    ])
      await run(scenario)
    console.log('Round', i + 1, 'passed')
  }
  console.log(
    rounds * 4,
    'fresh contexts passed. Scripted p95',
    durations.sort((a, b) => a - b)[Math.ceil(0.95 * durations.length) - 1],
    'ms',
  )
} finally {
  await browser.close()
}
