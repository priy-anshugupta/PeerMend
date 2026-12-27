import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'
const [path, scenario = 'candidate'] = process.argv.slice(2)
const variants = { before: 'Original link', candidate: 'Repaired link', wrong: 'Wrong amount' }
const app = process.env.BASE_URL || 'http://127.0.0.1:5173'
let browser
try {
  if (!path || !Object.hasOwn(variants, scenario))
    throw Error('Usage: npm run peermend -- path/to/contract.json [before|candidate|wrong]')
  const contract = JSON.parse(await readFile(path, 'utf8'))
  const config = await (await fetch(app + '/api/config')).json()
  if (
    config.caller !== app ||
    contract.caller?.origin !== app ||
    contract.peer?.origin !== config.peer ||
    !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(config.peer)
  )
    throw Error('This local fixture runner requires the original loopback origins.')
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
  const page = await browser.newPage()
  page.setDefaultTimeout(10000)
  await page.goto(app + '/?demo')
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  await click('View contract')
  const current = JSON.parse(await page.locator('dialog pre').innerText())
  if (!isDeepStrictEqual(current, contract)) throw Error('Contract differs from the approved fixture')
  await click('Close')
  await click('Choose test')
  await click(variants[scenario])
  await click('Allow and run')
  await page
    .locator('.subtitle .example')
    .getByText(/scripted/)
    .waitFor({ timeout: 35000 })
  await click('Raw JSON')
  const run = JSON.parse(await page.locator('pre').innerText())
  console.log(JSON.stringify(run, null, 2))
  process.exitCode =
    run.verdict === 'Passed'
      ? 0
      : [
            'Missing network',
            'Amount mismatch',
            'Blocked',
            'Invalid artifact',
            'Unavailable action',
          ].includes(run.verdict)
        ? 1
        : 2
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
} finally {
  await browser?.close()
}
