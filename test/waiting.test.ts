import { make, data } from './host.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { HOUR } from '../shared/model.js'
import { notificationLabel } from '../server/push.js'
import { notificationKeys } from '../server/api.js'

const picture =
  'data:image/jpeg;base64,/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwC8AIqO/9k='
const device = { token: 'a'.repeat(22), language: 'es' }
const avatar = { op: 'waitingProfile', alias: 'Vamos', photo: picture }
const endpoint = 'https://fcm.googleapis.com/fcm/send/example-subscription'
async function session(n = 2) {
  const h = make()
  const { admin, members, group, token } = await h.squad(n)
  await admin.act({ type: 'prefs', name: data.name, settings: { ...data.settings, photos: true } })
  const friend = h.client()
  await friend.post({ op: 'join', name: 'Zoe', token, group })
  const { id } = (await admin.get()).board!.pending[0]
  const writes = (body: object, expected = 200) => friend.post({ group, ...body }, expected)
  const received: string[] = []
  h.rt.publicBeta = true
  h.rt.nativePlatform = 'Android'
  h.rt.alerts = {
    available: () => true,
    send: async (s, notice, g) => {
      received.push(JSON.stringify({ s, notice, g }))
      return true
    },
  }
  return { ...h, group, token, admin, members, friend, id, writes, received }
}
test('a waiting screen names only the squad and organiser, with personal choices scoped to its session', async () => {
  const { group, admin, members, db, writes, friend, id } = await session()
  try {
    const item = (await friend.get(group)).waiting!
    assert.equal(item.squad, data.name)
    assert.equal(item.organiser, data.admin)
    assert.ok(item.nativeAlerts)
    assert.ok(item.photos)
    assert.equal((await friend.get(group)).board, undefined)
    await members[1].post({ group, ...avatar }, 400)
    await writes({ op: 'waitingProfile', alias: 'all three words' }, 400)
    await writes({ op: 'waitingProfile', alias: 'too-long-to-fit' }, 400)
    await writes({ op: 'waitingProfile', photo: 'data:image/jpeg;base64,/9j/ABCD' }, 400)
    await writes(avatar)
    const draft = (await friend.get(group)).waiting!
    assert.equal(draft.alias, 'Vamos')
    assert.ok(draft.hasPhoto)
    const owner = (await admin.get()).board!
    assert.equal(owner.pending[0].hasPhoto, true)
    assert.doesNotMatch(JSON.stringify(owner.pending), /Vamos|image\/jpeg|session/i)
    assert.doesNotMatch(JSON.stringify((await members[1].get()).board), /Zoe|Vamos/)
    await admin.post({ op: 'decide', id, accept: true })
    const b = (await friend.get(group)).board!
    const p = b.group.players.find((p) => p.id === b.me)!
    assert.equal(p.alias, 'Vamos')
    assert.equal(p.photo, picture)
    assert.ok(p.chosePhoto)
    assert.equal((await admin.get()).board!.space, undefined)
    const usage = db
      .prepare(
        "SELECT json_extract(body, '$.archive.space.photoBytes') AS bytes FROM riot_groups WHERE id=?",
      )
      .get(group)
    assert.equal(usage!.bytes, picture.length)
    await writes(avatar, 400)
  } finally {
    db.close()
  }
})
test('only explicit opt-in sends one generic approval alert after commit and never turns on ongoing alerts', async () => {
  const { group, admin, friend, id, writes, received, db, rt } = await session()
  try {
    const register = { op: 'approvalAlert', delivery: device }
    await admin.post({ ...register, group }, 400)
    await writes({ op: 'nativeAlerts', token: device.token }, 403)
    await writes({ op: 'approvalAlert', delivery: { token: 'abc' } }, 400)
    await writes(register)
    await writes(register)
    assert.equal((await friend.get(group)).waiting!.alert, true)
    assert.ok(!JSON.stringify(await admin.get()).includes(device.token))
    assert.deepEqual(received, [])
    const saved = rt.store.save
    let first = true
    rt.store.save = async (...args) => {
      assert.equal(received.length, 0)
      if (first) {
        first = false
        return false
      }
      return saved(...args)
    }
    await admin.post({ op: 'decide', id, accept: true })
    rt.store.save = saved
    const once = JSON.parse(received[0])
    assert.equal(once.s.token, device.token)
    assert.equal(once.s.language, 'es')
    assert.equal(once.g, group)
    assert.equal(notificationLabel(once.notice), 'You’re in!')
    assert.equal(once.notice.welcome, true)
    assert.doesNotMatch(JSON.stringify(once.notice), /Vamos|photo|Zoe|code/i)
    assert.equal((await friend.get(group)).board!.devices[0].push, false)
    await writes(register, 400)
    await admin.post({ op: 'decide', id, accept: true }, 400)
    assert.equal(received.length, 1)
  } finally {
    db.close()
  }
})
test('declines, opt-outs, withdrawals, invite cancellation and expiry do not send an approval alert', async () => {
  for (const decision of ['decline', 'withdraw', 'cancel', 'opt-out', 'expire', 'unsupported']) {
    const { db, admin, friend, id, group, received, writes, advance, rt } = await session()
    try {
      if (decision === 'unsupported') rt.alerts = undefined
      await writes({ op: 'approvalAlert', delivery: device }, decision === 'unsupported' ? 400 : 200)
      if (decision === 'withdraw') await writes({ op: 'leave' })
      if (decision === 'cancel') await admin.post({ op: 'cancel', kind: 'invite' })
      if (decision === 'expire') advance(25 * HOUR)
      if (decision === 'opt-out') {
        await writes({ op: 'approvalAlert', delivery: null })
        assert.ok(!(await friend.get(group)).waiting!.alert)
      }
      await admin.post(
        { op: 'decide', id, accept: decision !== 'decline' },
        ['cancel', 'withdraw', 'expire'].includes(decision) ? 400 : 200,
      )
      assert.deepEqual(received, [])
    } finally {
      db.close()
    }
  }
})
test('browser approval subscriptions use the configured key and the same restricted delivery hosts', async () => {
  const { db, writes, friend, group, rt, admin, id } = await session()
  try {
    rt.nativePlatform = undefined
    const subscription = { endpoint, keys: { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) } }
    await writes({ op: 'approvalAlert', delivery: device }, 400)
    await writes({ op: 'approvalAlert', delivery: { subscription } }, 400)
    rt.keys = await notificationKeys('https://example.test')
    assert.equal((await friend.get(group)).waiting?.vapid, rt.keys.publicKey)
    await writes(
      {
        op: 'approvalAlert',
        delivery: { subscription: { ...subscription, endpoint: 'https://example.com/not-a-push' } },
      },
      400,
    )
    await writes({ op: 'approvalAlert', delivery: { subscription } })
    assert.equal((await friend.get(group)).waiting?.alert, true)
    assert.ok(!JSON.stringify(await admin.get()).includes(endpoint))
    await writes({ op: 'approvalAlert', delivery: null })
    await admin.post({ op: 'decide', id, accept: true })
  } finally {
    db.close()
  }
})

test('disabling squad pictures clears an unapproved thumbnail even if the setting is later restored', async () => {
  const { admin, id, db, friend, group, writes } = await session()
  try {
    await writes(avatar)
    await admin.act({ type: 'prefs', name: data.name, settings: data.settings })
    await writes(avatar, 400)
    await admin.act({ type: 'prefs', name: data.name, settings: { ...data.settings, photos: true } })
    assert.ok(!(await friend.get(group)).waiting!.hasPhoto)
    await admin.post({ op: 'decide', id, accept: true })
    const b = (await friend.get(group)).board!
    assert.equal(b.group.players.find((p) => p.id === b.me)!.photo, undefined)
  } finally {
    db.close()
  }
})

test('browser approval sends one Web Push packet without opting the device into match alerts', async (t) => {
  const { db, writes, rt, admin, id, friend, group } = await session()
  try {
    const packets: string[] = []
    const ttls: string[] = []
    t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
      ttls.push(new Headers(options.headers).get('ttl') || '')
      packets.push(url)
      return new Response(null, { status: 201 })
    })
    rt.nativePlatform = undefined
    rt.keys = await notificationKeys('https://example.test')
    const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
      'deriveBits',
    ])
    const p256dh = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString(
      'base64url',
    )
    const auth = Buffer.alloc(16, 2).toString('base64url')
    await writes({
      op: 'approvalAlert',
      delivery: { subscription: { endpoint, keys: { auth, p256dh } } },
    })
    assert.equal(packets.length, 0)
    await admin.post({ op: 'decide', id, accept: true })
    assert.deepEqual(packets, [endpoint])
    assert.deepEqual(ttls, ['86400'])
    assert.equal((await friend.get(group)).board!.devices[0].push, false)
    await admin.post({ op: 'decide', id, accept: true }, 400)
    assert.deepEqual(packets, [endpoint])
  } finally {
    db.close()
  }
})
