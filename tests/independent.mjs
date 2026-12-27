// Only public JSON reads from the sites documented in Cognizant's Marrow Point example.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base = process.env.BASE_URL || 'http://127.0.0.1:5173'
assert(['http://127.0.0.1:5173', 'https://peermend.priy-anshugupta.workers.dev'].includes(base))
const sites = [
  'https://guesthouse.wwaw.org/tidewhistle_guesthouse',
  'https://harbor.wwaw.org/marrow_point_harbor_tours',
  'https://pizza.wwaw.org/little_oven_pizza',
]
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(30000)
  const origins = new Set(sites.map((url) => new URL(url).origin))
  const requests = []
  const denied = []
  await page.route('**/*', (route) => {
    const req = route.request(),
      url = new URL(req.url())
    if (req.method() === 'GET' && url.origin === base) return route.continue()
    if (
      req.method() === 'GET' &&
      origins.has(url.origin) &&
      /^\/(agent-manifest|links|[a-z_]+\.network)\.json$/.test(url.pathname)
    ) {
      requests.push(req.url())
      return route.continue()
    }
    denied.push(url.origin)
    return route.abort()
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  await page.goto(base + '/#/workbench')
  for (const [i, caller] of sites.entries()) {
    const peer = sites[(i + 1) % sites.length]
    await page.getByLabel('Caller network URL').fill(caller)
    await page.getByLabel('Peer network URL').fill(peer)
    const count = requests.length
    await click('Test connection')
    assert.equal(requests.length, count)
    await click('Allow and check')
    await page.locator('.results').waitFor()
    console.log(
      caller,
      '->',
      peer,
      await page.locator('.title .badge').innerText(),
      requests.length - count,
    )
    assert.equal(
      await page.locator('.title .badge').innerText(),
      'Link matched',
      await page.locator('.results').innerText(),
    )
    assert.equal(requests.length - count, 4)
    await click('New integration')
  }
  assert.deepEqual(denied, [])
} finally {
  await browser.close()
}
