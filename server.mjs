import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import * as inference from './services/ollama.mjs'
import { protocol } from './services/protocol.mjs'
const production = process.argv.includes('--production')
const port = Number(process.env.PORT || 5173)
const peerPort = Number(process.env.PEER_PORT || 5174)
const host = '127.0.0.1'
const vite = production
  ? null
  : await (
      await import('vite')
    ).createServer({ server: { middlewareMode: true, hmr: false }, appType: 'spa' })
const mime = {
  '.html': 'text/html;charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.mp4': 'video/mp4',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}
function serveStatic(path, res) {
  const base = resolve(production ? 'dist' : 'public')
  const file = resolve(base, '.' + (path === '/' ? '/index.html' : path))
  if (!file.startsWith(base + sep) || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream')
  createReadStream(file).pipe(res)
}
function launch(p, isPeer) {
  const server = createServer(async (req, res) => {
    try {
      const domain = req.headers.host?.split(':')[0]
      if (!['localhost', host].includes(domain)) return res.writeHead(403).end()
      const caller = 'http://' + domain + ':' + port,
        peer = 'http://' + domain + ':' + peerPort
      const url = new URL(req.url, isPeer ? peer : caller)
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Referrer-Policy', 'no-referrer')
      const request = new Request(url, {
        method: req.method,
        headers: {
          origin: req.headers.origin || '',
          'content-type': req.headers['content-type'] || '',
        },
        ...(req.method === 'POST' ? { body: req, duplex: 'half' } : {}),
      })
      const result = await protocol(request, { caller, peer, isPeer, inference })
      if (result) {
        res.writeHead(result.status, Object.fromEntries(result.headers))
        res.end(Buffer.from(await result.arrayBuffer()))
        return
      }
      if (isPeer && !url.pathname.startsWith('/runtime/')) return res.writeHead(404).end()
      if (/^\/(?:lab\/|api\/)/.test(url.pathname)) return res.writeHead(404).end()
      if (vite && !isPeer && !url.pathname.startsWith('/runtime/'))
        return vite.middlewares(req, res)
      serveStatic(url.pathname, res)
    } catch (e) {
      console.error(e.message)
      res.writeHead(500).end()
    }
  })
  server.listen(p, host, () =>
    console.log((isPeer ? 'Courier' : 'PeerMend') + ' http://' + host + ':' + p),
  )
}
launch(port, false)
launch(peerPort, true)
