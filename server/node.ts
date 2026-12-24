import { serveStatic } from './static.js'
import { inviteMeta } from './invite-card.js'
import { createServer } from 'node:http'
import { visitorAddress } from './proxy.js'
import { existsSync, readFileSync, mkdirSync, statSync } from 'node:fs'
import { resolve, join, extname, sep } from 'node:path'
import { type Runtime, bodyLimit, flushLateChanges } from './api.js'
import { sendCounts } from './usage.js'
import { localAPI } from './mobile.js'
import { archiveBudget } from './archive.js'
import { sqliteStore } from './local.js'
const dev = process.argv.includes('--dev')
const budget = archiveBudget(process.env.RIOT_ARCHIVE_MB)
const clientAddress = visitorAddress(process.env.RIOT_TRUSTED_PROXIES)
const port = Number(process.env.PORT || 5198)
const host = dev ? '127.0.0.1' : process.env.HOST || '127.0.0.1'
const origin = new URL(
  dev ? 'http://127.0.0.1:' + port : process.env.RIOT_ORIGIN || 'http://127.0.0.1:' + port,
)
const loop = ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)
if (
  (origin.protocol !== 'https:' && (!loop || origin.protocol !== 'http:')) ||
  origin.pathname !== '/' ||
  origin.username ||
  origin.password ||
  origin.hash ||
  origin.search
)
  throw Error('Use the full HTTPS origin without any path in RIOT_ORIGIN.')
const dir = resolve(process.env.RIOT_DATA || 'data')
if (!dev) mkdirSync(dir, { recursive: true, mode: 0o700 })
const config = join(dir, 'host.json')
function hostConfig() {
  return dev || !existsSync(config) ? {} : JSON.parse(readFileSync(config, 'utf8'))
}
const { db, store } = sqliteStore(dev ? ':memory:' : join(dir, 'riot.sqlite'))
const mornings = setInterval(async () => {
  try {
    await flushLateChanges({ store, keys: hostConfig().keys })
  } catch {
    console.warn('Could not check for delayed match alerts. Will retry next minute.')
  }
}, 60000)
mornings.unref()
const vite =
  dev && !process.argv.includes('--test')
    ? await (
        await import('vite')
      ).createServer({
        server: {
          middlewareMode: true,
          fs: {
            deny: [
              '.env',
              '.env.*',
              '**/*.{crt,pem}',
              '**/.git/**',
              '**/data/**',
              '**/backups/**',
              '**/*.sqlite*',
              '**/*.squad.json',
              '**/host.json*',
              '**/worker-secrets.json*',
              '**/wrangler.private*.json*',
              '**/.dev.vars*',
            ],
          },
        },
        appType: 'spa',
      })
    : undefined
const dist = resolve('dist')
const types: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.bin': 'application/octet-stream',
}
const server = createServer(async (req, res) => {
  const fail = (code = 404) => {
    if (!res.headersSent) res.writeHead(code)
    res.end()
  }
  try {
    if (!req.url?.startsWith('/') || req.url.startsWith('//')) return fail(400)
    const url = new URL(req.url, origin)
    if (url.origin !== origin.origin) return fail(400)
    if (url.pathname === '/health') {
      db.prepare('SELECT 1').get()
      res.writeHead(200, { 'Cache-Control': 'no-store' }).end('ok')
      return
    }
    if (req.headers.host?.toLowerCase() !== origin.host) return fail(421)
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Permissions-Policy', 'microphone=(),camera=(),geolocation=()')
    if (url.pathname.startsWith('/api/')) {
      const ctl = new AbortController()
      res.once('close', () => ctl.abort())
      const parts: Buffer[] = []
      let bytes = 0
      for await (const chunk of req) {
        bytes += chunk.length
        if (bytes > bodyLimit(url)) return fail(413)
        parts.push(chunk)
      }
      const headers = new Headers()
      for (const [k, v] of Object.entries(req.headers))
        if (v) headers.set(k, Array.isArray(v) ? v.join(', ') : v)
      const secrets = hostConfig()
      const runtime: Runtime = {
        store,
        operator: dev,
        reportUsage: process.env.RIOT_USAGE === 'off' ? undefined : sendCounts(),
        archiveBudget: budget,
        gzip: req.headers['accept-encoding']
          ?.split(',')
          .some((token) =>
            /^\s*gzip(?:\s*;\s*q=(?:1(?:\.0{0,3})?|0\.\d{0,2}[1-9]\d{0,2}))?\s*$/i.test(token),
          ),
        ip: clientAddress(req.socket.remoteAddress, headers.get('x-forwarded-for')),
        origin: origin.origin,
        secure: origin.protocol === 'https:',
        setupHash: secrets.setupHash,
        keys: secrets.keys,
        defer: (p) => {
          void p.catch(() => console.error('Could not send an alert'))
        },
      }
      const result = await localAPI(
        new Request(url, {
          method: req.method,
          headers,
          body: parts.length ? new Uint8Array(Buffer.concat(parts)) : undefined,
          signal: ctl.signal,
        }),
        runtime,
      )
      res.writeHead(result.status, Object.fromEntries(result.headers.entries()))
      res.end(Buffer.from(await result.arrayBuffer()))
      return
    }
    if (vite) {
      vite.middlewares(req, res)
      return
    }
    if (!['GET', 'HEAD'].includes(req.method || '')) return fail(405)
    const file = resolve(
      dist,
      '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)),
    )
    if (
      !file.startsWith(dist + sep) ||
      !existsSync(file) ||
      !types[extname(file)] ||
      !statSync(file).isFile()
    )
      return fail()
    res.setHeader(
      'Content-Security-Policy',
      url.pathname === '/reader/read.js'
        ? "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"
        : "default-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data: blob:; media-src blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    )
    res.setHeader('Content-Type', types[extname(file)])
    res.setHeader(
      'Cache-Control',
      url.pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    )
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const meta = inviteMeta(url)
      const page = readFileSync(file, 'utf8').replace(
        /(<meta\s+property="(og:[^"]+)"\s+content=")[^"]*/g,
        (original, prefix, property) => {
          const value = meta.get(property)
          return value
            ? prefix + value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
            : original
        },
      )
      await serveStatic(req, res, Buffer.from(page))
      return
    }
    await serveStatic(req, res, readFileSync(file))
  } catch {
    fail(500)
  }
})
server.requestTimeout = 20_000
server.listen(port, host, () => {
  // Let parallel, in-memory test squads bind separate loopback ports.
  if (dev && port === 0) {
    const address = server.address()
    if (!address || typeof address === 'string') throw Error('No loopback port available')
    origin.port = String(address.port)
    process.send?.({ origin: origin.origin })
  }
  console.log(
    'Padel Riot ' +
      (dev ? '· demo host · in-memory · ' : '') +
      origin.origin +
      (dev || existsSync(config) ? '' : ' · Run npm run setup to create your private link.'),
  )
})
if (dev && port === 0 && process.connected)
  process.once('disconnect', () => process.kill(process.pid, 'SIGTERM'))
for (const signal of ['SIGTERM', 'SIGINT'])
  process.once(signal, () => {
    clearInterval(mornings)
    void vite?.close()
    server.close(() => {
      db.close()
      process.exit(0)
    })
    server.closeAllConnections()
  })
