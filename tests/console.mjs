import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const base = process.env.BASE_URL || 'http://127.0.0.1:5173'
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 935 } })
  page.setDefaultTimeout(12000)
  const routes = [
    'dashboard',
    'agents',
    'workbench',
    'inspector',
    'traces',
    'diagnosis',
    'repairs',
    'monitoring',
    'docs',
    'settings',
  ]
  const errors = []
  const requests = []
  const go = async (route) => {
    await page.goto(base + '/#/' + route)
    await page
      .locator('.pmSide a[aria-current]')
      .filter({ has: page.locator('svg') })
      .waitFor({ state: 'attached' })
    await page.waitForFunction(
      (r) => document.querySelector('.pmSide a[aria-current]')?.hash === '#/' + r,
      route,
    )
  }
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const wait = (txt) => page.getByText(txt, { exact: true }).first().waitFor()
  const add = async (name, url) => {
    await click('Register agent')
    await page.getByLabel('Display name').fill(name)
    await page.getByLabel('Network URL').fill(url)
    await click('Save agent')
    await wait(name)
  }
  const from = 'https://caller.example/inbox',
    to = 'https://target.example/indexer'
  let destination = to
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', async (route) => {
    const url = route.request().url()
    if (new URL(url).origin === base) return route.continue()
    requests.push(url)
    const data = {
      'https://caller.example/agent-manifest.json': {
        networks: [{ name: 'inbox', hocon: 'graph.json', front_man: 'reader' }],
      },
      'https://caller.example/graph.json': { tools: [{ name: 'reader', tools: ['search'] }] },
      'https://caller.example/links.json': { networks: { inbox: { search: destination } } },
      'https://target.example/agent-manifest.json': {
        networks: [{ name: 'indexer', hocon: 'graph.json', front_man: 'backend' }],
      },
      'https://target.example/graph.json': { tools: [{ name: 'backend' }] },
    }
    assert(Object.hasOwn(data, url), url)
    await route.fulfill({ json: data[url], headers: { 'access-control-allow-origin': '*' } })
  })
  await page.goto(base)
  await page.waitForFunction(() => document.querySelector('video')?.currentTime > 0.1)
  await click('Pause animation')
  await page.waitForFunction(() => document.querySelector('video')?.paused)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'docs/home.png' })
  await page.getByRole('link', { name: 'Open dashboard' }).click()
  await wait('Test your first handoff.')
  await page.screenshot({ path: 'docs/dashboard.png' })
  await go('agents')
  await add('Source', from)
  await add('Destination', to)
  await page.reload()
  await wait('Source')
  await click('Edit Source')
  await page.getByLabel('Display name').fill('Primary')
  await click('Save agent')
  await click('Inspect')
  assert.equal(await page.getByLabel('Network URL').inputValue(), from)
  await go('agents')
  await click('Connect')
  assert.equal(await page.getByLabel('Caller network URL').inputValue(), from)
  await page.getByLabel('Peer network URL').fill(to)
  assert.equal(requests.length, 0)
  await click('Test connection')
  await click('Allow and check')
  await wait('Link matched')
  await page.clock.install()
  await go('monitoring')
  await page.getByLabel('Check interval').selectOption('1')
  await click('Start monitoring')
  await click('Allow recurring checks')
  await wait('Stop monitoring')
  destination = 'https://target.example/old'
  await page.clock.fastForward(61000)
  await wait('Link mismatch')
  assert.equal(requests.length, 10)
  await page.getByText('Regression detected',{exact:false}).waitFor()
  await click('Stop monitoring')
  await page.clock.fastForward(62000)
  assert.equal(requests.length, 10)
  await go('diagnosis')
  await wait('Resolve handoff')
  await go('repairs')
  await click('Open for review')
  await click('Review repair')
  await click('Review access')
  await click('Allow and check')
  await wait('Preview matched')
  const reportDownload=page.waitForEvent('download')
  await click('Download text report')
  assert.match((await reportDownload).suggestedFilename(), /\.txt$/)
  await go('repairs')
  await wait('Export tested patch')
  await go('dashboard')
  assert.deepEqual(
    await page
      .locator('.pmStats strong')
      .allTextContents()
      .then((x) => x.slice(0, 3)),
    ['2', '0', '1'],
  )
  await go('traces')
  await page.getByLabel('Trace filter').selectOption('preview')
  assert.equal(await page.locator('.saved').count(), 1)
  await go('settings')
  await click('Reduce motion')
  for (const r of routes) {
    await go(r)
    assert.doesNotMatch(
      await page.locator('body').innerText(),
      /pizza|courier|delivery|zone a|quote_v/i,
    )
    for (const width of [360, 390, 768, 1024, 1130, 1440]) {
      await page.setViewportSize({ width, height: 855 })
      const w = await page.evaluate(() => document.documentElement.scrollWidth)
      if (w > width) errors.push(r + ' ' + width + ' overflow ' + w)
    }
  }
  await go('agents')
  await click('Remove Primary')
  await click('Remove agent')
  assert.equal(await page.locator('.pmAgent').count(), 1)
  await go('settings')
  await click('Clear history')
  await page.getByRole('dialog').getByRole('button', { name: 'Clear history' }).click()
  await go('dashboard')
  await wait('Test your first handoff.')
  assert.deepEqual(errors, [])
  console.log(
    'Home video, registry, scheduled checks, regressions, review queue, filters, workspace isolation and all ten routes across six widths passed.',
  )
} finally {
  await browser.close()
}
