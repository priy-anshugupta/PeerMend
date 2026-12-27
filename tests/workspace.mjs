// No external hosts are contacted. Two unrelated names exercise variable paths and remapping.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const base = process.env.BASE_URL || 'http://127.0.0.1:5173'
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 935 } })
  const caller = 'https://editor.example/agents/newsroom',
    peer = 'https://words.example/translation'
  const click = (label) => page.getByRole('button', { name: label, exact: true }).first().click()
  const wait = (text) => page.getByText(text, { exact: true }).first().waitFor()
  page.setDefaultTimeout(8000)
  let contacted = 0
  const files = {
    'https://editor.example/agents/agent-manifest.json': {
      networks: [{ name: 'newsroom', hocon: 'editor.json', front_man: 'editor' }],
      allowed_peers: ['https://words.example'],
    },
    'https://editor.example/agents/editor.json': {
      tools: [{ name: 'editor', tools: ['translate'] }],
    },
    'https://editor.example/agents/links.json': {
      version: 1,
      networks: { newsroom: { translate: 'https://words.example/old_locale' } },
    },
    'https://words.example/agent-manifest.json': {
      networks: [{ name: 'translation', hocon: 'language.json', front_man: 'linguist' }],
    },
    'https://words.example/language.json': { tools: [{ name: 'linguist', tools: [] }] },
  }
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const address = route.request().url()
    if (new URL(address).origin === base) return route.continue()
    contacted++
    if (!Object.hasOwn(files, address)) {
      errors.push(address)
      return route.abort()
    }
    return route.fulfill({ json: files[address], headers: { 'access-control-allow-origin': '*' } })
  })
  await page.goto(base + '/#/workbench')
  await wait('New integration')
  await page.evaluate(() => document.fonts.ready)
  assert.doesNotMatch(
    await page.locator('body').innerText(),
    /delivery|pizza|courier|zone a|quote_v/i,
  )
  await page.screenshot({ path: 'docs/workbench.png', fullPage: true })
  await click('Toggle color theme')
  await page.mouse.move(0, 0)
  await page.screenshot({ path: 'docs/graphite.png', fullPage: true })
  await click('Toggle color theme')
  await page.getByLabel('Integration name').fill('Newsroom languages')
  await page.getByLabel('Caller network URL').fill(caller)
  await page.getByLabel('Peer network URL').fill(peer)
  await click('Test connection')
  await click('Decline')
  assert.equal(contacted, 0)
  await click('Test connection')
  await click('Allow and check')
  await wait('Link mismatch')
  assert.equal(contacted, 5)
  await click('Review repair')
  await click('Review access')
  await click('Allow and check')
  await wait('Preview matched')
  await click('Export preview patch')
  assert.equal(contacted, 10)
  await click('Check receipt')
  await page.getByLabel('Action name').fill('language_count')
  await page.getByLabel('Expected result').fill('{"count":32}')
  await page.getByLabel('Paste receipt').fill(
    JSON.stringify({
      version: 1,
      requestId: '123',
      caller,
      peer,
      status: 'succeeded',
      action: 'language_count',
      effect: 'read',
      result: { count: 32 },
    }),
  )
  await click('Compare receipt')
  await page.getByText('Receipt matches your expectation.', { exact: false }).waitFor()
  await page.getByLabel('Expected result').fill('{"count":31}')
  await click('Compare receipt')
  await page.getByText('Result mismatch.', { exact: false }).waitFor()
  await click('Close')
  await page.reload()
  await wait('Preview matched')
  await page.getByRole('link', { name: 'Execution traces' }).click()
  await page.getByRole('button', { name: /Link mismatch/ }).click()
  await click('Review repair')
  await click('Review access')
  files['https://editor.example/agents/links.json'].version = 2
  await click('Allow and check')
  await wait('Configuration changed')
  await click('Edit integration')
  files['https://editor.example/agents/links.json'].networks.newsroom.translate = peer
  await click('Test connection')
  await click('Allow and check')
  await wait('Link matched')
  await click('New integration')
  for (const width of [360, 390, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Overflow at ' + width,
    )
  }
  await page.getByRole('link', { name: 'Playground' }).last().click()
  await wait('Example trace')
  await page.getByRole('link', { name: 'Exit playground' }).click()
  await wait('Link matched')
  assert.deepEqual(errors, [])
  console.log(
    'Default workspace, consent, arbitrary network names, link repair, receipt checks, drift, history and demo isolation passed.',
  )
} finally {
  await browser.close()
}
