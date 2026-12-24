import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HOUR } from '../shared/model.js'
import { notificationKeys } from '../server/api.js'
import { make } from './host.js'

const booking = { day: '2026-11-05', time: '19:00', minutes: 90, venue: 'Harbour', court: '2', link: '' }
const token = (i: number) => i.toString(16).padStart(64, 'a')
async function enabled(n: number) {
  const h = make(':memory:', 16)
  const squad = await h.squad(n)
  const sent: { device: string; title: string }[] = []
  h.rt.publicBeta = true
  h.rt.nativePlatform = 'iOS'
  h.rt.alerts = {
    available: () => true,
    send: async (sub, note) => {
      sent.push({ device: sub.token, title: note.title })
      return true
    },
  }
  for (const [i, member] of squad.members.entries())
    await member.post({ op: 'nativeAlerts', token: token(i) })
  return { ...h, ...squad, sent }
}
test('a booking, sixteen replies and a team draw only interrupt the players needed', async () => {
  const { admin, members, db, sent, advance } = await enabled(16)
  try {
    const booked = await admin.act({ type: 'book', booking }),
      game = booked.game!
    assert.deepEqual(
      sent.map((s) => s.device).sort(),
      members
        .slice(1)
        .map((_, i) => token(i + 1))
        .sort(),
    )
    assert.ok(!booked.board!.group.notices.some((n) => n.game === game))
    sent.length = 0
    for (const [i, p] of members.entries()) await p.act({ type: 'answer', game, yes: i < 6 })
    assert.equal(sent.length, 0)
    const view = async () => (await admin.get()).board!.group.notices.filter((n) => n.game === game)
    assert.deepEqual(
      (await view()).map((n) => n.title),
      ['6 in, 10 out'],
    )
    await members[5].act({ type: 'answer', game, yes: false })
    assert.deepEqual(
      (await view()).map((n) => n.title),
      ['5 in, 11 out'],
    )
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    const board = (await admin.get()).board!
    const slots = board.group.games.find((m) => m.id === game)!.slots
    const players = board.group.players
    const devices = slots
      .map((id) => token(players.findIndex((p) => p.id === id)))
      .filter((d) => d !== token(0))
      .sort()
    assert.deepEqual(sent.map((s) => s.device).sort(), devices)
    assert.ok(sent.every((s) => s.title === 'Teams are locked'))
    sent.length = 0
    advance(12 * HOUR)
    const [a, ...others] = slots.map((id) => players.findIndex((p) => p.id === id))
    await members[a].act({
      type: 'score',
      game,
      score: {
        sets: [
          [6, 4],
          [6, 3],
        ],
        tiebreak: false,
        timed: false,
      },
    })
    assert.deepEqual(sent.map((s) => s.device).sort(), others.map(token).sort())
  } finally {
    db.close()
  }
})

test('each game keeps one reply summary and a new reply never resends the earlier booking', async () => {
  const { admin, members, sent, db } = await enabled(5)
  try {
    const a = (await admin.act({ type: 'book', booking })).game!
    const b = (await admin.act({ type: 'book', booking: { ...booking, day: '2026-11-06' } })).game!
    sent.length = 0
    await members[1].act({ type: 'answer', game: a, yes: false })
    await members[2].act({ type: 'answer', game: b, yes: true })
    const board = (await members[1].act({ type: 'answer', game: a, yes: true })).board!
    assert.deepEqual(
      board.group.notices.filter((n) => n.title.includes(' in, ')).map((n) => n.game),
      [b],
    )
    const notices = (await admin.get()).board!.group.notices
    assert.deepEqual(
      notices.slice(0, 2).map((n) => n.game),
      [a, b],
    )
    assert.deepEqual(
      notices.slice(0, 2).map((n) => n.title),
      ['1 in, 0 out', '1 in, 0 out'],
    )
    assert.equal(sent.length, 0)
  } finally {
    db.close()
  }
})

test('a cancelled browser subscription is removed and transient errors keep the other device', async (t) => {
  const h = make()
  try {
    const { admin, members } = await h.squad(4)
    h.rt.keys = await notificationKeys('https://example.test')
    const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
      'deriveBits',
    ])
    const p256dh = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString(
      'base64url',
    )
    const auth = Buffer.alloc(16, 2).toString('base64url')
    const calls: number[] = []
    t.mock.method(globalThis, 'fetch', async (input: string) => {
      const code = Number(input.split('/').at(-1))
      calls.push(code)
      return new Response(null, { status: code })
    })
    for (const [i, status] of [410, 404, 503].entries()) {
      const endpoint = 'https://fcm.googleapis.com/fcm/send/example/' + status
      await members[i + 1].post({ op: 'push', subscription: { endpoint, keys: { auth, p256dh } } })
    }
    await admin.act({ type: 'book', booking })
    assert.deepEqual(calls.sort(), [404, 410, 503])
    const current = await Promise.all(
      members.slice(1).map(async (p) => (await p.get()).board!.devices[0].push),
    )
    assert.deepEqual(current, [false, false, true])
    calls.length = 0
    await admin.act({ type: 'book', booking: { ...booking, day: '2026-11-06' } })
    assert.deepEqual(calls, [503])
    const endpoint = 'https://fcm.googleapis.com/fcm/send/example/410'
    await admin.post({ op: 'push', subscription: { endpoint, keys: { auth, p256dh } } })
    await admin.post({ op: 'testPush' })
    assert.equal((await admin.get()).board!.devices[0].push, false)
  } finally {
    h.db.close()
  }
})

test('an expired token cannot remove a replacement registered while delivery was in flight', async () => {
  const { admin, members, rt, db } = await enabled(3)
  try {
    let calls = 0
    rt.alerts!.send = async (sub, _note, _group, report) => {
      calls++
      if (sub.token === token(1)) await members[1].post({ op: 'nativeAlerts', token: token(9) })
      report?.(410, 'Unregistered')
      return false
    }
    await admin.act({ type: 'book', booking })
    assert.equal(calls, 2)
    assert.equal((await members[1].get()).board!.devices[0].push, true)
    assert.equal((await members[2].get()).board!.devices[0].push, false)
  } finally {
    db.close()
  }
})
