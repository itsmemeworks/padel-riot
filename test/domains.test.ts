import { test } from 'node:test'
import assert from 'node:assert/strict'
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
            assert.equal(req.url, root + path)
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
