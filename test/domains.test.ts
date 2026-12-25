import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pagePath, siteLanguages } from '../shared/pages'
// @ts-expect-error The separate front Worker is standard JavaScript.
import front from '../website/worker.mjs'
const root = 'https://padelriot.app'
const beta = 'https://beta.padelriot.app'
const cloud = 'https://cloud.padelriot.app'
const request = (url: string, method = 'GET') =>
  front.fetch(new Request(url, { method }), {}) as Promise<Response>

test('public domains preserve language, deep paths and browser-owned fragments on a single Cloud origin', async () => {
  for (const [entry, expected, code] of [
    [beta + '/', cloud + '/', 307],
    [beta + '/?lang=es', cloud + '/?lang=es', 307],
    [beta + '/open', cloud + '/open', 307],
    [root + '/open', cloud + '/open', 307],
    [root + '/app', cloud + '/', 307],
    [root + '/app?lang=fr', cloud + '/?lang=fr', 307],
    [root + '/create?lang=it', cloud + '/?lang=it#create', 307],
    [root + '/install', root + '/#install', 307],
    [root + '/demo', root + '/#demo', 307],
    ['https://www.padelriot.app/?lang=de', root + '/?lang=de', 308],
    [root + '/privacy', cloud + '/about.html', 307],
    [root + '/contact', cloud + '/about.html#contact', 307],
    [root + '/help?lang=es', cloud + '/?lang=es#help', 307],
    [root + '/support', cloud + '/#help', 307],
    [root + '/terms', cloud + '/about.html#terms', 307],
  ] as const) {
    for (const method of ['GET', 'HEAD']) {
      const r = await request(entry, method)
      assert.equal(r.status, code)
      assert.equal(r.headers.get('Location'), expected)
      assert.equal(r.headers.get('Referrer-Policy'), 'no-referrer')
      assert.equal(r.headers.get('Set-Cookie'), null)
      assert.equal(await r.text(), '')
    }
  }
})
test('public aliases always stay on the intended host and never handle app writes', async () => {
  for (const path of [
    '//elsewhere.invalid/path',
    '/%2f%2felsewhere.invalid',
    '/?next=https://elsewhere.invalid',
    '/open#local-only',
  ]) {
    const r = await request(beta + path)
    const dest = new URL(r.headers.get('Location')!)
    assert.equal(dest.origin, cloud)
    assert.equal(dest.hash, '')
  }
  for (const host of [beta, root, 'https://www.padelriot.app']) {
    assert.equal((await request(host + '/api/riot', 'POST')).status, 405)
  }
  assert.equal((await request(root + '/api/riot')).status, 404)
  assert.equal((await request('https://elsewhere.invalid/')).status, 404)
})
test('public content can be cached without forwarding cookies or accepting arbitrary asset paths', async () => {
  for (const path of ['/', '/cover.png', '/padel-riot-source.zip']) {
    const r = await front.fetch(
      new Request(root + path + '?lang=es', {
        headers: { Cookie: 'local=only', 'If-None-Match': '"asset"' },
      }),
      {
        ASSETS: {
          async fetch(req: Request) {
            assert.equal(req.url, root + (path === '/' ? '/es/' : path))
            assert.equal(req.headers.get('cookie'), null)
            assert.equal(req.headers.get('if-none-match'), '"asset"')
            return new Response('static')
          },
        },
      },
    )
    assert.equal(await r.text(), 'static')
    assert.equal(r.headers.get('X-Frame-Options'), 'DENY')
    if (path.endsWith('.zip')) assert.equal(r.headers.get('Content-Type'), 'application/zip')
  }
})

test('both public previews work without a client and all other paths stay closed', async () => {
  const assets: string[] = []
  const env = {
    ASSETS: {
      async fetch(req: Request) {
        assets.push(req.url)
        return new Response('public')
      },
    },
  }
  for (const [entry, dest] of [
    ['/', '/'],
    ['/?lang=es-MX', '/es/'],
    ['/es/', '/es/'],
    ['/?lang=fr', '/fr/'],
    ['/?lang=en', '/'],
    ['/?lang=ja', '/'],
    ['/fi/', '/fi/'],
  ]) {
    const r = await front.fetch(new Request(root + entry), env)
    assert.equal(assets.at(-1), root + dest)
    assert.equal(r.headers.get('Link'), '<' + root + dest + '>; rel="canonical"')
    assert.match(r.headers.get('Cache-Control'), /must-revalidate/)
  }
  for (const path of ['/es', '/es/index.html', '/da'])
    assert.equal(
      (await request(root + path)).headers.get('location'),
      root + path.slice(0, 3) + '/',
      path,
    )
  const map = await (await request(root + '/sitemap.xml')).text()
  assert.equal(map.match(/<loc>/g)!.length, siteLanguages.length)
  for (const lang of siteLanguages) {
    const address = root + '/' + pagePath(lang)
    assert.ok(map.includes('<loc>' + address + '</loc>'), lang)
    // Each page lists every language, itself included.
    assert.equal(map.split(`hreflang="${lang}" href="${address}"`).length - 1, siteLanguages.length)
  }
  for (const file of [
    '/assets/site-ad1hu_0-.js',
    '/assets/Demo-283dq4ta.js',
    '/fonts/anton.woff2',
    '/club.webp',
    '/share-es.jpg',
    '/share-fi.jpg',
    '/favicon.ico',
    '/favicon.svg',
    '/icon-192.png',
    '/llms.txt',
    '/touch.png',
  ]) {
    const r = await front.fetch(new Request(root + file + '?query=never-forward'), env)
    assert.equal(assets.at(-1), root + file)
    assert.equal(r.status, 200)
    if (file.endsWith('.js')) assert.match(r.headers.get('Cache-Control'), /immutable/)
  }
  for (const file of [
    '/assets/private.js',
    '/assets/test-abcdefgh.js.map',
    '/app.js',
    '/es/personal',
    '/en/',
    '/ja/',
    '/share-ja.jpg',
    '/assets/%2Ffoo-aaaaaaaa.js',
    '/.env',
  ])
    assert.equal((await request(root + file)).status, 404)
})
