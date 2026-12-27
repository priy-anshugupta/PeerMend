// Run the deployed entry points with two independent, synthetic HTTPS origins.
// Playwright intercepts every request. The test never uses a remote model or host.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { resolve, sep, extname } from 'node:path'
import worker from '../services/worker.mjs'
const caller = 'https://app.example',
  peer = 'https://second.example'
let modelCalls = 0
const ASSETS = {
  async fetch(req) {
    const path = new URL(req.url).pathname
    const target = resolve('dist', '.' + (path === '/' ? '/index.html' : path))
    if (!target.startsWith(resolve('dist') + sep)) return new Response(null, { status: 404 })
    const types = {
      '.mjs': 'text/javascript',
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.svg': 'image/svg+xml',
      '.css': 'text/css',
      '.woff2': 'font/woff2',
      '.webp': 'image/webp',
      '.mp4': 'video/mp4',
    }
    try {
      return new Response(await readFile(target), {
        headers: { 'Content-Type': types[extname(target)] || 'application/octet-stream' },
      })
    } catch {
      return new Response(null, { status: 404 })
    }
  },
}
const env = {
  ASSETS,
  ROLE: 'caller',
  CALLER: caller,
  PEER: peer,
  FREE_AI: 'off',
  AI: {
    async run(model, body) {
      modelCalls++
      assert.equal(model, '@cf/google/gemma-4-26b-a4b-it')
      assert.equal(body.stream, false)
      assert.equal(body.chat_template_kwargs.enable_thinking, false)
      assert.equal(body.max_completion_tokens, 1536)
      if (!body.messages.some((m) => m.role === 'tool')) {
        const name = body.tools.some((t) => t.function.name === 'website_read_case')
          ? 'website_read_case'
          : 'unknown'
        return { choices: [{ message: { tool_calls: [{ function: { name, arguments: '{}' } }] } }] }
      }
      return { choices: [{ message: { content: 'Read the active workspace scope.' } }] }
    },
  },
}
const send = (payload, o = caller) =>
  worker.fetch(
    new Request(caller + '/api/hosted/v1/chat/completions', {
      method: 'POST',
      headers: { origin: o, 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    env,
  )
assert.equal((await send({})).status, 503)
env.FREE_AI = 'verified'
assert.equal((await send({}, peer)).status, 403)
assert.equal(
  (
    await send({
      messages: [{ role: 'user', content: 'x' }],
      tools: [{ function: { name: 'unregistered' } }],
    })
  ).status,
  400,
)
assert.equal(modelCalls, 0)
assert.equal((await worker.fetch(new Request(peer + '/agent-manifest.json'), env)).status, 404)
const b = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
try {
  const page = await b.newPage()
  const failures = []
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => failures.push(e.message))
  await page.route('**/*', async (route) => {
    const r = route.request(),
      url = new URL(r.url())
    if (![caller, peer].includes(url.origin)) {
      failures.push(url.origin)
      return route.abort()
    }
    const req = new Request(url, {
      method: r.method(),
      headers: await r.allHeaders(),
      body: r.postDataBuffer() ?? undefined,
    })
    const response = await worker.fetch(req, {
      ...env,
      ROLE: url.origin === caller ? 'caller' : 'peer',
    })
    return route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: Buffer.from(await response.arrayBuffer()),
    })
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const wait = (txt) => page.getByText(txt, { exact: true }).first().waitFor()
  await page.goto(caller)
  await page.locator('[data-agent-check=input]').fill('What is the active case?')
  await click('Send question')
  await wait('Read the active workspace scope.')
  assert.equal(modelCalls, 2)
  await page.goto(caller + '/?demo')
  await wait('Example trace')
  await click('Run test')
  await click('Allow and run')
  await wait('Network name mismatch')
  await click('Review repair')
  await click('Try in sandbox')
  await click('Allow and run')
  await wait('Repair verified in sandbox')
  await click('Raw JSON')
  const verified = JSON.parse(await page.locator('pre').innerText())
  assert.equal(verified.receipt.feeMinor, 4900)
  assert.equal(verified.verified, true)
  assert.equal(verified.peer, peer)
  await click('Test wrong amount')
  await click('Allow and run')
  await wait('Receipt does not match')
  assert.equal(modelCalls, 2)
  assert.deepEqual(failures, [])
  console.log(
    'Both HTTPS Worker handlers passed with intercepted origins and simulated inference. Verified original failure, repair, and rejection of an incorrect receipt.',
  )
} finally {
  await b.close()
}
