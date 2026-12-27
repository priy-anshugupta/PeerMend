import { protocol } from './protocol.mjs'
import { hosted } from './hosted.mjs'

const denied = () => new Response('Not found', { status: 404 })
export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    const { CALLER: caller, PEER: peer } = env
    const isPeer = env.ROLE === 'peer'
    if (!caller || !peer || caller === peer || url.origin !== (isPeer ? peer : caller))
      return denied()
    if (!['GET', 'HEAD', 'POST'].includes(req.method)) return new Response(null, { status: 405 })
    if (
      req.method === 'POST' &&
      (isPeer ||
        !['/lab/script/v1/chat/completions', '/api/hosted/v1/chat/completions'].includes(
          url.pathname,
        ))
    )
      return denied()
    if (
      req.method === 'POST' &&
      (req.headers.get('Origin') !== caller ||
        !req.headers.get('Content-Type')?.startsWith('application/json'))
    )
      return new Response(null, { status: 403 })
    if (req.method === 'POST' && Number(req.headers.get('Content-Length')) > 65536)
      return new Response(null, { status: 413 })
    const response = await protocol(req, { caller, peer, isPeer, inference: hosted(env) })
    if (response) {
      response.headers.set('X-Content-Type-Options', 'nosniff')
      response.headers.set('Referrer-Policy', 'no-referrer')
      return response
    }
    if (isPeer && !url.pathname.startsWith('/runtime/')) return denied()
    if (/^\/(api|lab)\//.test(url.pathname)) return denied()
    return env.ASSETS.fetch(req)
  },
}
