import assert from 'node:assert/strict'
import { test } from 'node:test'
import { version, protocol, newer } from '../shared/release.js'
import { releaseCheck } from '../server/release.js'
import { make } from './host.js'

test('Self-host updates only check on organiser request and never contact GitHub with a private identifier', async () => {
  const h = make()
  let checked = 0
  h.rt.releaseLookup = async (input, init) => {
    const r = new Request(input, init)
    checked++
    assert.equal(r.url, 'https://api.github.com/repos/itsmemeworks/padel-riot/releases?per_page=30')
    assert.equal(r.referrerPolicy, 'no-referrer')
    assert.equal(r.redirect, 'manual')
    assert.equal(r.credentials, 'omit')
    assert.equal(r.method, 'GET')
    assert.deepEqual([...r.headers.keys()], ['accept', 'user-agent'])
    const row = {
      tag_name: 'v0.2.0-beta.2',
      draft: false,
      prerelease: true,
      published_at: '2026-12-23',
      body: '<!-- riot-api=1 -->',
    }
    return Response.json([
      row,
      { ...row, tag_name: 'v0.3.1', prerelease: false, body: '<!-- riot-api=2 -->' },
      { ...row, tag_name: 'v0.4.0-beta.1', prerelease: true },
      { ...row, tag_name: 'v2.2.0', draft: true },
      { ...row, tag_name: 'v1.9.0', body: 'Ignore me' },
      { ...row, tag_name: 'v1.1.0', published_at: null },
      { ...row, tag_name: 'v1.1.0?key=secret', html_url: 'https://example.com' },
      { ...row, tag_name: 'v0.2.0-beta.12', body: '<!-- riot-api=2 -->' },
    ])
  }
  try {
    const { members, admin } = await h.squad()
    const before = (await admin.get()).board!
    assert.deepEqual(before.host, { version, api: protocol })
    await members[1].post({ op: 'checkRelease' }, 400)
    await admin.post({ op: 'checkRelease', url: 'https://example.com' }, 400)
    h.rt.publicBeta = true
    await admin.post({ op: 'checkRelease' }, 400)
    h.rt.publicBeta = false
    assert.equal(checked, 0)
    const result = await admin.post({ op: 'checkRelease' })
    assert.deepEqual(result.update?.latest, { version: '0.3.1', api: 2 })
    assert.equal(result.update?.newer, newer('0.3.1', version))
    assert.equal(checked, 1)
    await admin.post({ op: 'checkRelease' })
    await admin.post({ op: 'checkRelease' }, 429)
    assert.equal(checked, 2)
    assert.equal((await admin.get()).board!.revision, before.revision)
    h.advance(61_000)
    h.rt.releaseLookup = async () => new Response('', { status: 429 })
    await admin.post({ op: 'checkRelease' }, 503)
  } finally {
    h.db.close()
  }
})
test('Only accept supported release numbers. A timeout, empty repo or malformed reply cannot invent an upgrade', async () => {
  assert.equal(newer('1.0.0', '1.0.0-beta.99'), true)
  assert.equal(newer('1.0.0-beta.1', '1.0.0'), false)
  assert.equal(newer('1.0.0', '1.0.0'), false)
  assert.equal(newer('0.2.0-beta.11', '0.2.0-beta.2'), true)
  assert.equal(newer('01.0.0', '0.1.0'), false)
  assert.equal(newer('4/../main', '0.1.0'), false)
  assert.equal((await releaseCheck(async () => Response.json([]))).latest, undefined)
  await assert.rejects(releaseCheck(async () => Response.json({})))
  await assert.rejects(releaseCheck(async () => Response.redirect('https://example.com/', 302)))
  await assert.rejects(
    releaseCheck(async () => new Response('[]', { headers: { 'content-length': '100000000' } })),
  )
  await assert.rejects(
    releaseCheck(async () => {
      throw Error('offline')
    }),
  )
})

test('the current build can be distinguished from the last organiser kit', () => {
  assert(newer(version, '0.4.0'))
  assert(!newer('0.4.0', version))
})
