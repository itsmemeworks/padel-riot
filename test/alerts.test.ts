import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { flushLateChanges } from '../server/api.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HOUR } from '../shared/model.js'
import { notificationKeys } from '../server/api.js'
import { make } from './host.js'

const booking = { day: '2026-11-05', time: '19:00', minutes: 90, venue: 'Harbour', court: '2', link: '' }
const token = (i: number) => i.toString(16).padStart(64, 'a')
async function enabled(n: number, file = ':memory:') {
  const h = make(file, 16)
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
for (const mode of ['rotation', 'lottery', 'mix'] as const) {
  test('every yes receives one playing or resting alert · ' + mode, async () => {
    const { admin, members, db, sent } = await enabled(mode === 'mix' ? 8 : 16)
    try {
      const game = (await admin.act({ type: 'book', booking })).game!
      sent.length = 0
      for (const p of members) await p.act({ type: 'answer', game, yes: true })
      const result = await admin.act({
        type: 'lock',
        game,
        mode,
        friendly: true,
        ...(mode === 'lottery' ? { cutoff: 60 } : {}),
      })
      const group = result.board!.group
      const match = group.games.find((m) => m.id === game)!
      if (mode !== 'mix') await admin.act({ type: 'pair', game })
      assert.equal(sent.length, members.length)
      for (const [i, p] of group.players.entries()) {
        const outcome = sent.filter((s) => s.device === token(i))
        assert.equal(outcome.length, 1)
        assert.equal(
          outcome[0].title,
          match.slots.includes(p.id)
            ? 'You’re playing!'
            : match.reserve
              ? 'You’re resting this one. Want to be on standby?'
              : 'You’re resting this one.',
        )
        assert.ok(
          (await members[i].get()).board!.group.notices.some((n) => n.title === outcome[0].title),
        )
      }
    } finally {
      db.close()
    }
  })
}
test('two courts share one reserve list and each player gets one draw result', async () => {
  const { admin, members, db, sent } = await enabled(11)
  try {
    const game = (await admin.act({ type: 'book', booking, secondCourt: 'West' })).game!
    sent.length = 0
    for (const p of members) await p.act({ type: 'answer', game, yes: true })
    const result = await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    for (const match of result.board!.group.games) await admin.act({ type: 'pair', game: match.id })
    assert.equal(new Set(sent.map((s) => s.device)).size, 11)
    assert.equal(sent.filter((s) => s.title === 'You’re playing!').length, 8)
    assert.equal(sent.filter((s) => s.title === 'You’re resting this one.').length, 3)
    assert.equal(sent.length, 11)
  } finally {
    db.close()
  }
})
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
    assert.equal(sent.length, 5)
    for (const [i, p] of players.entries()) {
      assert.deepEqual(
        sent.filter((s) => s.device === token(i)).map((s) => s.title),
        i >= 5 ? [] : [slots.includes(p.id) ? 'You’re playing!' : 'You’re resting this one.'],
      )
    }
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

for (const time of ['19:00', '09:00'])
  test('overnight changes for a ' + time + ' match respect squad time', async () => {
    const { admin, members, rt, db, advance, sent } = await enabled(5)
    try {
      const game = (await admin.act({ type: 'book', booking: { ...booking, day: '2026-11-06', time } }))
        .game!
      for (const p of members) await p.act({ type: 'answer', game, yes: true })
      await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
      const { group } = (await admin.act({ type: 'pair', game })).board!
      const selected = group.games.find((m) => m.id === game)!.slots
      const i = group.players.findIndex((p) => p.id === selected[0])
      sent.length = 0
      advance(16 * HOUR)
      await members[i].act({ type: 'answer', game, yes: false })
      assert.equal(sent.length, time === '19:00' ? 0 : 4, 'pushes at 02:00')
      const restarted = { ...rt }
      advance(6 * HOUR - 1)
      await flushLateChanges(restarted)
      assert.equal(sent.length, time === '19:00' ? 0 : 4, 'pushes before 08:00')
      advance(1)
      await Promise.all([flushLateChanges(rt), flushLateChanges(restarted)])
      await flushLateChanges(rt)
      assert.equal(new Set(sent.map((n) => n.device)).size, 4)
      assert.equal(sent.length, 4)
      assert(!sent.some((n) => n.device === token(i)))
    } finally {
      db.close()
    }
  })

test('a morning change survives a host restart with no devices left online', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'morning-'))
  try {
    const file = join(folder, 'store.sqlite')
    const { admin, members, rt, db, sent, advance } = await enabled(5, file)
    try {
      const game = (await admin.act({ type: 'book', booking: { ...booking, day: '2026-11-06' } })).game!
      for (const p of members) await p.act({ type: 'answer', game, yes: true })
      const { group } = (await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true }))
        .board!
      const selected = group.games.find((m) => m.id === game)!.slots
      advance(13 * HOUR)
      sent.length = 0
      await members[group.players.findIndex((p) => p.id === selected[0])].act({
        type: 'answer',
        game,
        yes: false,
      })
      assert.equal(sent.length, 0)
    } finally {
      db.close()
    }
    const fresh = make(file, 16)
    try {
      fresh.advance(22 * HOUR)
      await flushLateChanges({ ...fresh.rt, alerts: rt.alerts })
      assert.equal(sent.length, 4)
      assert.equal(fresh.db.prepare('SELECT * FROM riot_wakes').all().length, 0)
    } finally {
      fresh.db.close()
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
