// Test the local model interface with deterministic tool calls.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const base = process.env.BASE_URL || 'http://127.0.0.1:5173'
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(8500)

  const choices = []
  const leaks = []
  const invoked = []
  const answers = []
  page.on('request', (req) => {
    if (!['127.0.0.1', 'localhost'].includes(new URL(req.url()).hostname)) leaks.push(req.url())
  })
  await page.route('**/api/local/v1/chat/completions', async (route) => {
    const req = route.request()

    const { tools, messages } = req.postDataJSON()
    const names = tools.map((t) => t.function.name)
    const done = messages.some((m) => m.role === 'tool')
    const identity = names.includes('diagnostician')
      ? 'lead'
      : names.includes('website_read_evidence')
        ? 'diagnosis'
        : names.includes('website_list_candidates')
          ? 'repair'
          : names.includes('delivery')
            ? 'shop'
            : 'courier'
    const target = done
      ? null
      : identity === 'lead'
        ? choices.shift()
        : {
            diagnosis: 'website_read_evidence',
            repair: 'website_preview_candidate',
            shop: 'delivery',
            courier: 'website_quote_fee',
          }[identity]
    if (done) answers.push(messages.find((m) => m.role === 'tool').content)
    const input = ['diagnostician', 'repair_planner', 'delivery'].includes(target)
      ? { request: 'Price zone A' }
      : target === 'website_quote_fee'
        ? { zone: 'A' }
        : {}
    if (target) invoked.push(target)
    const delta = target
      ? {
          tool_calls: [
            {
              index: 0,
              id: crypto.randomUUID(),
              function: { name: target, arguments: JSON.stringify(input) },
            },
          ],
        }
      : { content: 'Read evidence via ' + identity }
    const chunk = {
      model: 'test-double',
      choices: [{ index: 0, delta, finish_reason: target ? 'tool_calls' : 'stop' }],
    }
    await route.fulfill({
      status: 200,
      headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*' },
      body: 'data: ' + JSON.stringify(chunk) + '\n\ndata: [DONE]\n\n',
    })
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  await page.goto(base + '/?demo')
  await click('Settings')
  await page.getByText('Local AI · Qwen 3', { exact: true }).click()
  await click('Save settings')
  for (const specialist of ['diagnostician', 'repair_planner']) {
    choices.push(specialist)
    await page.locator('[data-agent-check=input]').fill(specialist)
    await click('Send question')
    await page
      .locator('.msg.reply')
      .nth(specialist === 'diagnostician' ? 0 : 1)
      .waitFor()
  }
  await click('Review repair')
  await click('Try in sandbox')
  await click('Allow and run')
  await page.getByText('Repair verified in sandbox', { exact: true }).waitFor()
  console.log('Calls with test double:', invoked)
  assert.deepEqual(invoked, [
    'diagnostician',
    'website_read_evidence',
    'repair_planner',
    'website_preview_candidate',
    'delivery',
    'delivery',
    'website_quote_fee',
  ])
  assert(answers.some((t) => t.includes('Missing network')))
  assert(answers.some((t) => t.includes('R1')))
  assert.deepEqual(leaks, [])
  console.log(
    'Both specialists, browser handoff and local traffic isolation passed with an intercepted provider.',
  )
} finally {
  await browser.close()
}
