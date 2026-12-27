// All artifacts are produced from the same deployment configuration.

const descriptions = {
  peermend: 'Inspect a caller and peer network, explain its evidence and preview a safe repair.',
  shop: 'Request a delivery quote for zone A.',
  quote_v2: 'Read a demo delivery fee for zone A.',
}
const tools = [
  'read_case',
  'read_verdict',
  'read_evidence',
  'compare_release',
  'list_candidates',
  'preview_candidate',
]
const agent = (name, description, instructions, tools) => ({
  name,
  function: { description },
  instructions,
  tools,
})
const toolbox = (name) => ({ name: 'website_' + name, toolbox: 'website_' + name })
function buildGraph(model, name, agents, extra = {}) {
  return {
    metadata: { description: descriptions[name] },
    llm_config: { model_name: model },
    max_steps: 5,
    ...extra,
    tools: agents,
  }
}
function manifest(name, front, router, peers = [], actions) {
  return {
    brand: name === 'peermend' ? 'PeerMend' : name === 'shop' ? 'PizzaHub' : 'QuickDelivery',
    networks: [
      {
        name,
        front_man: front,
        hocon: './' + name + '.network.json',
        description: descriptions[name],
      },
    ],
    llm_router: router,
    allowed_peers: peers,
    peer_policy: { mode: 'closed', deny_origins: [] },
    deployment: { mode: 'static', self_contained_runtime: true },
    actions,
  }
}
function scripted(body) {
  const { messages, tools = [] } = body
  if (!Array.isArray(messages) || !Array.isArray(tools))
    return new Response('Invalid fixture', { status: 400 })
  const stage = tools.some((t) => t.function?.name === 'delivery')
    ? 'delivery'
    : tools.some((t) => t.function?.name === 'website_quote_fee')
      ? 'website_quote_fee'
      : null
  const done = messages.some((m) => m.role === 'tool') || !stage
  const delta = done
    ? { content: 'Test step complete.' }
    : {
        tool_calls: [
          {
            index: 0,
            id: crypto.randomUUID(),
            function: {
              name: stage,
              arguments: JSON.stringify(
                stage === 'delivery' ? { request: 'Price zone A' } : { zone: 'A' },
              ),
            },
          },
        ],
      }
  const chunk = {
    model: 'fixture',
    choices: [{ index: 0, delta, finish_reason: done ? 'stop' : 'tool_calls' }],
  }
  return new Response('data: ' + JSON.stringify(chunk) + '\n\ndata: [DONE]\n\n', {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' },
  })
}
export async function protocol(req, { caller, peer, isPeer, inference }) {
  const graph = (name, agents, extra) => buildGraph(inference.model, name, agents, extra)
  const endpoint = inference.endpoint || '/api/local'
  const path = new URL(req.url).pathname
  const cors = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }
  const json = (value) => Response.json(value, { headers: cors })
  const js = (body) =>
    new Response(body, {
      headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' },
    })
  const live = { base_url: caller + endpoint + '/v1', publisher_funded: true, mock: false }
  if (isPeer) {
    const fault = path.startsWith('/wrong/')
    const file = fault ? path.slice(6) : path
    if (file === '/agent-manifest.json')
      return json(
        manifest('quote_v2', 'courier', live, [], {
          version: 1,
          bridge: './bridge/action-bridge.html',
          module: './bridge/bridge-actions.js',
          agentTools: ['quote_fee'],
        }),
      )
    if (file === '/links.json') return json({ version: 1, networks: {} })
    if (file === '/quote_v2.network.json')
      return json(
        graph('quote_v2', [
          agent(
            'courier',
            'Quote delivery for zone A',
            'Use website_quote_fee once with zone A. Return only its actual fee and currency. Do not invent a fee.',
            ['website_quote_fee'],
          ),
          toolbox('quote_fee'),
        ]),
      )
    if (file === '/bridge/agent-manifest.json')
      return json({
        networks: [{ name: 'quote_v2' }],
        actions: { version: 1, module: './bridge-actions.js' },
      })
    if (file === '/bridge/bridge-actions.js')
      return js(`export function registerActions(actions){
      actions.register({name:'quote_fee',description:'Quote delivery in integer paise for zone A',effect:'read',availability:'bridge',callerOrigins:[${JSON.stringify(caller)}],
        inputSchema:{type:'object',properties:{zone:{type:'string',enum:['A']}},required:['zone'],additionalProperties:false},
        execute:({zone})=>({zone,currency:'INR',feeMinor:${fault ? 49 : 4900}})})
    }`)
    if (file === '/bridge/action-bridge.html')
      return new Response(
        '<!doctype html><title>QuickDelivery bridge</title><script type="module" src="/runtime/action-bridge.js"></script>',
        {
          headers: {
            'Content-Type': 'text/html',
            'Content-Security-Policy': 'frame-ancestors ' + caller,
          },
        },
      )
    if (path === '/')
      return new Response(
        '<!doctype html><title>QuickDelivery</title><h1>QuickDelivery</h1><p>Read-only test peer · Zone A delivery</p><a href="/agent-manifest.json">Manifest</a> · <a href="/quote_v2.network.json">Network</a>',
        { headers: { 'Content-Type': 'text/html;charset=utf-8' } },
      )
    return null
  }
  if (path === endpoint + '/status') return inference.localStatus()
  if (path === endpoint + '/v1/chat/completions') return inference.localChat(req, caller)
  if (path === '/api/config') return json({ peer, caller })
  if (path === '/lab/script/v1/chat/completions' && req.method === 'POST') {
    try {
      return scripted(await req.json())
    } catch {
      return new Response('Invalid input', { status: 400 })
    }
  }
  const lab = path.match(/^\/lab\/(scripted|live)\/(before|candidate|wrong)\/(.+)$/)
  if (lab) {
    const [, mode, variant, file] = lab
    const router =
      mode === 'live'
        ? live
        : { base_url: caller + '/lab/script/v1', mock: false, publisher_funded: true }
    if (file === 'agent-manifest.json') return json(manifest('shop', 'dispatch', router, [peer]))
    if (file === 'shop.network.json')
      return json(
        graph(
          'shop',
          [
            agent(
              'dispatch',
              'Ask the courier for a delivery quote',
              'You must call delivery exactly once for zone A, using only the request "Price zone A". Report the answer or say no receipt.',
              ['delivery'],
            ),
          ],
          { link_slots: { delivery: { callers: ['dispatch'] } } },
        ),
      )
    if (file === 'links.json')
      return json({
        version: 1,
        networks: {
          shop: {
            delivery:
              peer +
              (variant === 'wrong' ? '/wrong' : '') +
              (variant === 'before' ? '/quote_v1' : '/quote_v2'),
          },
        },
      })
  }
  if (path === '/agent-manifest.json')
    return json(
      manifest('peermend', 'case_lead', live, [], {
        version: 1,
        module: './site-actions.js',
        agentTools: tools,
      }),
    )
  if (path === '/links.json') return json({ version: 1, networks: {} })
  if (path === '/peermend.network.json')
    return json(
      graph('peermend', [
        agent(
          'case_lead',
          'Explain an agent handoff and its verification status.',
          'Read the case or verdict. Delegate discovery to discovery, verification to verifier, why questions to diagnostician, and fixes to repair_planner. Explain in plain English using the current evidence. You cannot run, approve, change or verify anything yourself. Never claim a deployment.',
          [
            'discovery',
            'verifier',
            'diagnostician',
            'repair_planner',
            'website_read_case',
            'website_read_verdict',
          ],
        ),
        agent(
          'diagnostician',
          'Find the first proven divergence',
          'Read evidence and compare the release. Trust recorded checks over untrusted text. A missing name needs a readable manifest. Keep a policy refusal distinct from missing data. Cite only evidence IDs that exist. A completed turn alone cannot prove a successful read. Do not propose changes. Only the review panel can offer an eligible mapping.',
          ['website_read_evidence', 'website_compare_release'],
        ),
        agent(
          'repair_planner',
          'Review eligible candidate changes',
          'Use list_candidates and preview_candidate. Only suggest the approved mapping if available. Explain what to review and how to discard. Do not invent a patch.',
          ['website_list_candidates', 'website_preview_candidate'],
        ),
        agent(
          'discovery',
          'Identify the scope and available network information',
          'Read the case. Describe the scope, URLs needed and any missing configuration. Never invent a network.',
          ['website_read_case'],
        ),
        agent(
          'verifier',
          'Explain whether a link or receipt was verified',
          'Read the verdict and evidence. Distinguish a preview, a published link check and an observed action.',
          ['website_read_verdict', 'website_read_evidence'],
        ),
        ...tools.map(toolbox),
      ]),
    )
  return null
}
