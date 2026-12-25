import { paint } from '../src/design.ts'
import { askedLanguage, pageLanguage, pagePath, siteLanguages } from '../shared/pages.ts'
// Public showcase only. There is no session, API proxy or database on this Worker.
const site = 'padelriot.app'
const cloud = 'cloud.' + site
const assets = new Set([
  ...siteLanguages.flatMap((lang) => ['/' + pagePath(lang), '/share-' + lang + '.jpg']),
  '/cover.png',
  '/favicon.ico',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/llms.txt',
  '/ball.webp',
  '/club.webp',
  '/fonts/anton.woff2',
  '/fonts/variable-dm-sans.woff2',
  '/padel-riot-source.zip',
  '/touch.png',
  '/logo.svg',
  '/racket-on-dark.svg',
  '/racket-on-light.svg',
  '/wordmark-line-on-dark.svg',
  '/wordmark-line-on-light.svg',
  '/wordmark-stacked-on-dark.svg',
])
const script = /^\/assets\/[a-zA-Z]+-[a-zA-Z0-9_-]{8,32}\.js$/
// Every language lists all the others, so search shows people their own.
const alternates = [...siteLanguages, 'x-default']
  .map(
    (lang) =>
      `<xhtml:link rel="alternate" hreflang="${lang}" href="https://${site}/${lang === 'x-default' ? '' : pagePath(lang)}"/>`,
  )
  .join('')
const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' +
  siteLanguages
    .map((lang) => `<url><loc>https://${site}/${pagePath(lang)}</loc>${alternates}</url>`)
    .join('') +
  '</urlset>\n'
const headers = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
}
function redirect(host, url, path = url.pathname, fragment = '', status = 307) {
  // Never resolve the path as a base URL. A double slash must not change hosts.
  const target = new URL('https://' + host)
  target.pathname = path
  target.search = url.search
  // With no explicit fragment the browser carries its own fragment across.
  // An invite/device secret is never a query parameter or sent to this Worker.
  if (fragment) target.hash = fragment
  return new Response(null, { status, headers: { ...headers, Location: target.href } })
}
function text(req, value, type = 'text/plain', status = 200, extra = {}) {
  return new Response(req.method === 'HEAD' ? null : value, {
    status,
    headers: { ...headers, 'Content-Type': type + '; charset=utf-8', ...extra },
  })
}
const websitePaths = new Map([
  ['/demo', 'demo'],
  ['/install', 'install'],
  ['/self-host', 'install'],
  ['/hosting', 'hosting'],
  ['/pricing', 'hosting'],
])
export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    const { hostname, pathname } = url
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return text(req, 'Method not allowed', 'text/plain', 405, { Allow: 'GET, HEAD' })
    }
    if (hostname === 'www.' + site) return redirect(site, url, pathname, '', 308)
    if (hostname === 'beta.' + site) return redirect(cloud, url)
    if (hostname !== site) return text(req, 'Not found', 'text/plain', 404)
    if (url.protocol !== 'https:' || pathname === '/index.html')
      return redirect(site, url, pathname === '/index.html' ? '/' : pathname, '', 308)
    if (pathname === '/open' || pathname === '/insights' || pathname === '/about.html') {
      return redirect(cloud, url)
    }
    if (pathname === '/about' || pathname === '/privacy') return redirect(cloud, url, '/about.html')
    if (pathname === '/contact' || pathname === '/terms') {
      return redirect(cloud, url, '/about.html', pathname.slice(1))
    }
    if (pathname === '/help' || pathname === '/support') return redirect(cloud, url, '/', 'help')
    if (pathname === '/beta' || pathname === '/cloud' || pathname === '/app')
      return redirect(cloud, url, '/')
    if (pathname === '/create') return redirect(cloud, url, '/', 'create')
    if (websitePaths.has(pathname)) return redirect(site, url, '/', websitePaths.get(pathname))
    const [, code] = pathname.match(/^\/([a-z]{2})(?:\/index\.html)?$/) || []
    if (code && pageLanguage(code + '/')) return redirect(site, url, '/' + code + '/', '', 308)
    if (pathname === '/robots.txt') {
      return text(req, 'User-agent: *\nAllow: /\nSitemap: https://' + site + '/sitemap.xml\n')
    }
    if (pathname === '/sitemap.xml') {
      return text(req, sitemap, 'application/xml')
    }
    if (pathname === '/apple-touch-icon.png') return redirect(site, url, '/touch.png')
    if (!assets.has(pathname) && !script.test(pathname)) {
      return text(
        req,
        `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Padel Riot · 404</title><body style="background:${paint.website};color:${paint.white};padding:8vw;font:1.25rem system-ui"><h1>Just out.</h1><p>That page isn’t here.</p><a style="color:${paint.returnLink}" href="/">Back to Padel Riot</a></body></html>`,
        'text/html',
        404,
      )
    }
    // A ?lang=es link gets the Spanish page and preview too. Never pass a query,
    // cookie, invite fragment or other personalised input to asset storage.
    const asked = pathname === '/' && askedLanguage(url.searchParams.get('lang'))
    const file = asked ? '/' + pagePath(asked) : pathname
    const page = pageLanguage(file.slice(1)) !== undefined
    const request = new Request('https://' + site + file, { method: req.method })
    for (const h of ['if-none-match', 'if-modified-since', 'range']) {
      if (req.headers.has(h)) request.headers.set(h, req.headers.get(h))
    }
    const res = await env.ASSETS.fetch(request)
    const out = new Response(res.body, res)
    for (const [name, value] of Object.entries(headers)) out.headers.set(name, value)
    out.headers.set(
      'Cache-Control',
      page || pathname.endsWith('.zip')
        ? 'public, max-age=0, must-revalidate'
        : script.test(file) && res.ok
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=3600',
    )
    if (pathname === '/padel-riot-source.zip') {
      out.headers.set('Content-Type', 'application/zip')
      out.headers.set('Content-Disposition', 'attachment; filename="padel-riot-source.zip"')
      out.headers.set('X-Robots-Tag', 'noindex')
    }
    if (page) out.headers.set('Link', '<https://padelriot.app' + file + '>; rel="canonical"')
    return out
  },
}
