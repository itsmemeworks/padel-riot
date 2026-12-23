import test from 'node:test'
import assert from 'node:assert/strict'
import type { Reply } from '../shared/protocol.js'
import { HOUR } from '../shared/model.js'
import { handle, signedInPlayer } from '../server/api.js'
import { mobile } from '../server/mobile.js'
import { make } from './host.js'

const day = HOUR * 24
async function setUp(h: ReturnType<typeof make>) {
  const { admin, members, group } = await h.squad(2)
  const page = 'https://squad.example/api/riot?group=' + group
  const session = (client = admin) => client.mobileHeader(group)
  const get = (client = admin, suffix = '') =>
    new Request(page + suffix, {
      headers: {
        cookie: '__Host-riot-' + session(client).replace('.', '='),
      },
    })
  const open = (client = admin, suffix = '') => handle(get(client, suffix), h.rt)
  return { admin, mate: members[1], group, session, get, open }
}

test('playing every week renews the same cookie, with at most one write every 24 hours', async () => {
  const h = make()
  try {
    const { admin, open, session, group } = await setUp(h)
    const current = session()
    const rev = await h.rt.store.revision(group)
    assert.ok(rev)
    h.advance(day - 1)
    assert.equal((await open()).headers.get('set-cookie'), null)
    assert.equal(await h.rt.store.revision(group), rev)
    h.advance(1)
    const first = await Promise.all([open(), open(), open()])
    assert(first.every((x) => x.status === 200))
    const renewed = first.filter((x) => x.headers.has('set-cookie'))
    assert.equal(renewed.length, 1)
    const cookie = renewed[0].headers.get('set-cookie')!
    assert(cookie.startsWith('__Host-riot-' + current.replace('.', '=') + ';'))
    assert.match(cookie, /Path=\/; HttpOnly; SameSite=Lax; Max-Age=15552000; Secure/)
    assert.equal(await h.rt.store.revision(group), rev + 1)
    for (let week = 1; week <= 60; week++) {
      h.advance(7 * day)
      const response = await open()
      assert.equal(response.status, 200)
      assert(response.headers.has('set-cookie'))
      const board = ((await response.json()) as Reply).board!
      assert.equal(board.devices.length, 1)
      assert.equal(board.devices[0].current, true)
      assert.equal((await open()).headers.has('set-cookie'), false)
    }
    assert.equal(admin.mobileHeader(group), current)
  } finally {
    h.db.close()
  }
})

test('inactive credentials expire server-side in the lobby, on reads and writes and on Cloud-only routes', async () => {
  const h = make()
  try {
    const { admin, mate, open, get, group } = await setUp(h)
    h.advance(day * 179)
    await mate.get()
    assert((await signedInPlayer(get(), h.rt, group))?.admin)
    h.advance(day)
    assert.equal(await signedInPlayer(get(), h.rt, group), undefined)
    assert.equal((await admin.hit()).lobby?.groups.length, 0)
    const denied = await open()
    assert.equal(denied.status, 403)
    assert.equal(denied.headers.has('set-cookie'), false)
    await admin.post({ op: 'issue', kind: 'invite' }, 403)
    await admin.hit(
      undefined,
      '?group=' + group + '&wait=1&rev=' + (await h.rt.store.revision(group)),
      403,
    )
    await mate.get()
    await mate.post({ op: 'issue', kind: 'link' })
    const stored = JSON.parse((await h.rt.store.read(group))!.body)
    assert.equal(stored.devices.length, 1)
  } finally {
    h.db.close()
  }
})

test('renewing one browser never refreshes a dormant copy of the same profile', async () => {
  const h = make()
  try {
    const { admin, group } = await setUp(h)
    const phone = h.client()
    const link = (await admin.post({ op: 'issue', kind: 'link' })).token!.value
    await phone.post({ op: 'device', token: link, group })
    h.advance(120 * day)
    assert.equal((await admin.get()).board!.devices.length, 2)
    h.advance(60 * day)
    const b = (await admin.get()).board!
    assert.equal(b.devices.length, 1)
    await phone.get(group, 403)
  } finally {
    h.db.close()
  }
})

for (const platform of ['iOS', 'Android'])
  test(platform + ' stays signed in through the mobile API without receiving cookies', async () => {
    const h = make()
    try {
      const { group, session } = await setUp(h)
      const load = () =>
        mobile(
          new Request('https://squad.example/api/mobile?group=' + group, {
            headers: {
              'X-Riot-Native': platform,
              'X-Riot-Devices': session(),
            },
          }),
          h.rt,
        )
      for (let turn = 1; turn <= 3; turn++) {
        h.advance(90 * day)
        const res = await load()
        assert.equal(res.status, 200)
        assert.equal(res.headers.has('set-cookie'), false)
        assert.ok(((await res.json()) as { club?: unknown }).club)
      }
      h.advance(180 * day)
      assert.equal((await load()).status, 403)
    } finally {
      h.db.close()
    }
  })

test('a revocation racing a daily renewal wins, with no fresh cookie for the retired device', async () => {
  const h = make()
  try {
    const { admin, group, open } = await setUp(h)
    const second = h.client()
    const token = (await admin.post({ op: 'issue', kind: 'link' })).token!.value
    const linked = (await second.post({ op: 'device', token, group })).board!
    const id = linked.devices.find((d) => d.current)!.id
    h.advance(day)
    const save = h.rt.store.save
    h.rt.store.save = async (...args) => {
      h.rt.store.save = save
      await admin.post({ op: 'revoke', id })
      return save(...args)
    }
    const response = await open(second)
    assert.equal(response.status, 403)
    assert.equal(response.headers.has('set-cookie'), false)
    await second.get(group, 403)
  } finally {
    h.db.close()
  }
})
