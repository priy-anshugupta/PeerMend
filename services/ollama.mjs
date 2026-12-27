// Only a locally installed model can be selected. No forwarding, redirects or downloads.
export const model = 'qwen3:1.7b'
const base = 'http://127.0.0.1:11434/api/'
async function available() {
  const res = await fetch(base + 'tags', { redirect: 'error', signal: AbortSignal.timeout(2000) })
  const { models } = await res.json()
  return models.some((m) => m.name === model && !m.remote_model && !m.remote_host)
}
export async function localStatus() {
  return Response.json(
    { model, ready: await available().catch(() => false) },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
export async function localChat(req, caller) {
  if (
    req.method !== 'POST' ||
    req.headers.get('origin') !== caller ||
    !req.headers.get('content-type')?.includes('application/json')
  )
    return new Response(null, { status: 403 })
  try {
    let size = 0
    const chunks = []
    for await (const chunk of req.body) {
      size += chunk.length
      if (size > 131072) return new Response(null, { status: 413 })
      chunks.push(chunk)
    }
    const { messages, tools } = JSON.parse(Buffer.concat(chunks).toString())
    if (!Array.isArray(messages) || messages.length > 80) return new Response(null, { status: 400 })
    if (!(await available())) throw Error()
    const history = messages.map(({ role, content, tool_calls }) => ({
      role,
      content: typeof content === 'string' ? content : '',
      ...(tool_calls?.length
        ? {
            tool_calls: tool_calls.map(({ function: f }) => ({
              function: {
                name: f.name,
                arguments:
                  typeof f.arguments === 'string' ? JSON.parse(f.arguments || '{}') : f.arguments,
              },
            })),
          }
        : {}),
    }))
    // Give the model a display unit without changing the original receipt or its assertion.
    const last = history.at(-1)
    if (last?.role === 'tool' && messages.at(-1).name === 'website_quote_fee') {
      try {
        const receipt = JSON.parse(last.content)
        const { feeMinor, currency } = receipt.result ?? {}
        if (
          receipt.status === 'succeeded' &&
          currency === 'INR' &&
          Number.isSafeInteger(feeMinor)
        ) {
          const amount = (feeMinor / 100).toFixed(2)
          last.content = JSON.stringify({ zone: receipt.result.zone, amount: 'INR ' + amount })
          history.push({
            role: 'user',
            content:
              'Return the formatted INR amount exactly as given in the tool result. No conversion.',
          })
        }
      } catch {
        // Preserve error messages as returned by the runtime.
      }
    }
    const response = await fetch(base + 'chat', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(60000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: history,
        tools,
        think: false,
        stream: false,
        options: { temperature: 0, num_predict: 360, num_ctx: 4096 },
      }),
    })
    if (!response.ok) throw Error()
    const { message } = await response.json()
    // Some Qwen runs serialize a single native tool request as plain JSON.
    // Only accept an exact, advertised Playground read on the first turn.
    if (
      !message.tool_calls?.length &&
      tools?.length === 1 &&
      !history.some((m) => m.role === 'tool')
    ) {
      const allowed = tools[0].function?.name
      try {
        const call = JSON.parse(message.content)
        if (
          call.name === allowed &&
          Object.keys(call).length === 2 &&
          Object.keys(call.arguments).length === 1 &&
          ((allowed === 'website_quote_fee' && call.arguments.zone === 'A') ||
            (allowed === 'delivery' && call.arguments.request === 'Price zone A'))
        ) {
          message.tool_calls = [{ function: call }]
        }
      } catch {
        /* Ordinary text is a final assistant answer. */
      }
    }
    const calls = message.tool_calls?.map(({ function: f }, index) => ({
      index,
      id: crypto.randomUUID(),
      type: 'function',
      function: { name: f.name, arguments: JSON.stringify(f.arguments) },
    }))
    const delta = calls?.length ? { tool_calls: calls } : { content: message.content }
    const chunk = {
      model,
      choices: [{ index: 0, delta, finish_reason: calls?.length ? 'tool_calls' : 'stop' }],
    }
    return new Response('data: ' + JSON.stringify(chunk) + '\n\ndata: [DONE]\n\n', {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' },
    })
  } catch {
    return new Response('Local model unavailable', { status: 503 })
  }
}
