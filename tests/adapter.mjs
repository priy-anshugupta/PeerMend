// Exercise a real, read-only receipt with the project's own controlled staging pair.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base = process.env.BASE_URL || 'http://127.0.0.1:5173'
const hosted = base === 'https://peermend.priy-anshugupta.workers.dev'
assert(hosted || base === 'http://127.0.0.1:5173')
const peerOrigin = hosted
  ? 'https://peermend-peer.priy-anshugupta.workers.dev'
  : 'http://127.0.0.1:5174'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const unexpected = []
  await page.route('**/*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (
      [base, peerOrigin].includes(url.origin) &&
      (request.method() === 'GET' || url.href === base + '/lab/script/v1/chat/completions')
    )
      return route.continue()
    unexpected.push(url.origin + url.pathname)
    return route.abort()
  })
  await page.goto(base + '/probe.html')
  const receipts = await page.evaluate(async (peerOrigin) => {
    const { Engine } = await import('/runtime/index.js')
    const { observeRead } = await import('/peermend.js')
    const site = location.origin + '/lab/scripted/candidate'
    const engine = new Engine({ originUrl: site })
    engine.onConsent = async (info) =>
      info.kind === 'network' && info.peerOrigin === new URL(peerOrigin).host ? 'allow' : 'decline'
    const results = []
    const before = engine.actions.execute
    const remove = observeRead(engine, {
      caller: site + '/shop',
      peer: peerOrigin + '/quote_v2',
      action: 'quote_fee',
      project: ({ feeMinor, currency }) => ({ feeMinor, currency }),
      onReceipt: (data) => results.push(data),
    })
    try {
      await engine.run('Price zone A')
    } finally {
      remove()
    }
    if (engine.actions.execute !== before) throw Error('Adapter did not detach')
    return results
  }, peerOrigin)
  assert.equal(receipts.length, 1)
  const [receipt] = receipts
  assert.deepEqual(receipt.result, { currency: 'INR', feeMinor: 4900 })
  assert(receipt.requestId && receipt.effect === 'read')
  if (hosted) {
    await page.goto(base + '/#/workbench')
    const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
    await page.getByLabel('Caller network URL').fill(receipt.caller)
    await page.getByLabel('Peer network URL').fill(receipt.peer)
    await click('Check receipt')
    await page.getByLabel('Action name').fill('quote_fee')
    await page.getByLabel('Expected result').fill(JSON.stringify(receipt.result))
    await page.getByLabel('Paste receipt').fill(JSON.stringify(receipt))
    await click('Compare receipt')
    await page.getByText('Receipt matches your expectation.', { exact: false }).waitFor()
    await page.getByLabel('Expected result').fill('{"currency":"INR","feeMinor":49}')
    await click('Compare receipt')
    await page.getByText('Result mismatch.', { exact: false }).waitFor()
    console.log(
      'The deployed receipt checker accepted the exact projection and rejected an incorrect expectation.',
    )
  }
  assert.deepEqual(unexpected, [])
  console.log('Single controlled read, two selected fields and adapter detach passed.')
} finally {
  await browser.close()
}
