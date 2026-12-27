// Only bind Workers AI on an explicitly verified Workers Free account.
// Never accept user-supplied endpoints, models, credentials, or execution parameters.
const model = '@cf/google/gemma-4-26b-a4b-it'
const allow = new Set([
  'website_read_case',
  'website_read_verdict',
  'website_read_evidence',
  'website_compare_release',
  'website_list_candidates',
  'website_preview_candidate',
  'diagnostician',
  'discovery',
  'verifier',
  'repair_planner',
  'delivery',
  'website_quote_fee',
])
const budgets = new Map()
function limited(key) {
  const now = Date.now()
  if (budgets.size > 2048) budgets.clear()
  let budget = budgets.get(key)
  if (!budget || budget.until <= now) {
    budget = { count: 0, until: now + 60000 }
    budgets.set(key, budget)
  }
  return ++budget.count > 18
}
const error = (status) =>
  Response.json(
    { error: { message: 'Assistant unavailable. Guided checks remain available.' } },
    { status },
  )
async function readBody(req) {
  if (!req.body) return null
  const reader = req.body.getReader()
  const dec = new TextDecoder()
  let size = 0,
    text = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if ((size += value.length) > 65536) {
      await reader.cancel()
      return null
    }
    text += dec.decode(value, { stream: true })
  }
  return JSON.parse(text + dec.decode())
}
export function hosted(env) {
  const enabled = env.FREE_AI === 'verified' && !!env.AI && env.ROLE === 'caller'
  return {
    model,
    endpoint: '/api/hosted',
    localStatus: () =>
      Response.json({ ready: enabled, model }, { headers: { 'Cache-Control': 'no-store' } }),
    async localChat(req) {
      if (req.method !== 'POST' || req.headers.get('origin') !== env.CALLER) return error(403)
      if (!enabled) return error(503)
      if (limited(req.headers.get('cf-connecting-ip') || 'unknown')) return error(429)
      let payload
      try {
        payload = await readBody(req)
      } catch {
        return error(400)
      }
      const { messages, tools = [] } = payload || {}
      if (
        !Array.isArray(messages) ||
        !messages.length ||
        messages.length > 32 ||
        !Array.isArray(tools) ||
        tools.length > 10 ||
        tools.some((t) => !allow.has(t?.function?.name))
      )
        return error(400)
      if (
        messages.some(
          (m) =>
            !['system', 'user', 'assistant', 'tool'].includes(m?.role) ||
            (m.content != null && typeof m.content !== 'string'),
        )
      )
        return error(400)
      try {
        const input = messages.map(({ role, content, tool_calls, tool_call_id, name }) => ({
          role,
          content: content ?? '',
          tool_calls,
          tool_call_id,
          name,
        }))
        // Keep the original receipt for assertions. Show the model the display amount.
        const last = input.at(-1)
        if (last?.role === 'tool' && last.name === 'website_quote_fee') {
          try {
            const receipt = JSON.parse(last.content)
            const { feeMinor, currency, zone } = receipt.result ?? {}
            if (
              receipt.status === 'succeeded' &&
              currency === 'INR' &&
              Number.isSafeInteger(feeMinor)
            ) {
              last.content = JSON.stringify({ zone, amount: 'INR ' + (feeMinor / 100).toFixed(2) })
            }
          } catch {
            // Leave tool errors intact.
          }
        }
        const raw = await env.AI.run(model, {
          messages: input,
          ...(tools.length ? { tools } : {}),
          stream: false,
          temperature: 0,
          chat_template_kwargs: { enable_thinking: false },
          max_completion_tokens: 1536,
        })
        const answer = raw.choices?.[0]?.message || raw
        const calls = answer.tool_calls?.map((call, index) => {
          const f = call.function || call
          if (!tools.some((t) => t.function.name === f.name)) throw Error('Tool unavailable')
          return {
            index,
            type: 'function',
            id: call.id || crypto.randomUUID(),
            function: {
              name: f.name,
              arguments:
                typeof f.arguments === 'string' ? f.arguments : JSON.stringify(f.arguments ?? {}),
            },
          }
        })
        const content = answer.content ?? answer.response
        if (!calls?.length && (typeof content !== 'string' || !content.trim())) return error(503)
        const delta = calls?.length ? { tool_calls: calls } : { content }
        const chunk = {
          model,
          choices: [{ index: 0, delta, finish_reason: calls?.length ? 'tool_calls' : 'stop' }],
        }
        return new Response('data: ' + JSON.stringify(chunk) + '\n\ndata: [DONE]\n\n', {
          headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' },
        })
      } catch {
        return error(503)
      }
    },
  }
}
