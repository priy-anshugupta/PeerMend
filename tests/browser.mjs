import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const base = process.env.BASE_URL || 'http://127.0.0.1:5173'
const { peer } = await (await fetch(base + '/api/config')).json()
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const click = (name) =>
    page.getByRole('button', { name, exact: true }).first().click({ timeout: 5000 })
  const wait = (text) => page.getByText(text, { exact: true }).first().waitFor({ timeout: 10000 })
  let contacts = 0
  page.on('request', (req) => {
    if (new URL(req.url()).origin === peer) contacts++
  })
  await page.goto(base + '/?demo')
  await wait('Example trace')
  await click('Scenarios')
  await click('Run scenario')
  await wait('Link mismatch')
  await click('Approve local preview')
  await page.getByText('Preview matched', { exact: false }).first().waitFor()
  await page.getByLabel('Condition').selectOption('1')
  await click('Run scenario')
  await wait('Policy conflict')
  await click('Close')
  await click('Run test')
  await click('Decline')
  await wait('Permission declined')
  assert.equal(contacts, 0)
  await click('Run test')
  await click('Allow and run')
  await wait('Network name mismatch')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'docs/failure.png', fullPage: true })
  assert(contacts > 0)
  await click('Review repair')
  await page.getByRole('dialog').waitFor()
  await page.screenshot({ path: 'docs/review.png', animations: 'disabled' })
  await click('Try in sandbox')
  await click('Allow and run')
  await wait('Repair verified in sandbox')
  await page.screenshot({ path: 'docs/verified.png', fullPage: true })
  await click('Raw JSON')
  const result = JSON.parse(await page.locator('pre').innerText())
  assert(result.verified && result.parent)
  assert.equal(result.receipt.feeMinor, 4900)
  await click('Export')
  const file = page.waitForEvent('download')
  await click('Verified link patch · JSON')
  assert.equal((await file).suggestedFilename(), 'links.patch.json')
  await click('Close')
  await click('Run history')
  await click('Pin baseline')
  await click('Workbench')
  await click('Test wrong amount')
  await click('Allow and run')
  await wait('Receipt does not match')
  await page.screenshot({ path: 'docs/negative-control.png', fullPage: true })
  await click('Raw JSON')
  const wrong = JSON.parse(await page.locator('pre').innerText())
  assert.equal(wrong.receipt.feeMinor, 49)
  assert.equal(wrong.verdict, 'Amount mismatch')
  await page.reload()
  await wait('Receipt does not match')
  await click('Run history')
  assert.equal(await page.locator('.runRow').count(), 4)
  await click('Clear history')
  await page.getByRole('dialog').getByRole('button', { name: 'Clear history' }).click()
  await click('Open workbench')
  await wait('Example trace')
  await click('Inspector')
  await page.getByLabel('Network URL').fill('https://127.0.0.1/test')
  await click('Inspect network')
  await page.getByRole('alert').waitFor({ timeout: 3000 })
  await click('Workbench')
  await click('Why did this fail?')
  await page.locator('.msg.reply').waitFor({ timeout: 3000 })
  for (const width of [360, 390, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Layout overflow on ' + width,
    )
  }
  assert.deepEqual(errors, [])
  console.log(
    'Browser checks passed: consent, original, repair, export, negative control, history, inspector, guided help, six widths.',
  )
} finally {
  await browser.close()
}
