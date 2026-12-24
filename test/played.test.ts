import assert from 'node:assert/strict'
import { test } from 'node:test'
import { make } from './host.js'
import { HOUR, confirmed } from '../shared/model.js'
import { verifyRecords } from '../shared/rotation.js'
import { round } from '../shared/play.js'
import { view } from '../server/mobile.js'
const booking = {
  day: '2026-11-05',
  time: '14:00',
  minutes: 90,
  venue: 'Harbour Club',
  court: 'West',
  link: '',
}
const score = {
  sets: [
    [6, 4],
    [6, 2],
  ] as [number, number][],
  timed: false,
  tiebreak: false,
}
async function setup(h: ReturnType<typeof make>, replies: number, two = false) {
  const { admin, members } = await h.squad(two ? 8 : 5)
  const game = (await admin.act({ type: 'book', booking, ...(two ? { secondCourt: 'East' } : {}) }))
    .game!
  const players = await Promise.all(members.map(async (c) => (await c.get()).board!.me))
  for (const c of members.slice(0, replies)) await c.act({ type: 'answer', game, yes: true })
  const board = async () => (await admin.get()).board!
  const match = async () => (await board()).group.games.find((m) => m.id === game)!
  return { game, players, admin, members, board, match }
}
test('three replies: the organiser records the actual pairs, a player scores and all four review', async () => {
  const h = make()
  try {
    const { game, players, admin, members, match, board } = await setup(h, 3)
    const slots = [players[2], players[3], players[1], players[0]]
    const played = { type: 'played' as const, game, slots }
    await admin.act(played, 400)
    const original = await match()
    h.advance(7 * HOUR)
    await members[1].act(played, 400)
    await admin.act({ ...played, slots: [...slots.slice(0, 3), slots[1]] }, 400)
    await admin.act({ ...played, slots: slots.slice(1) }, 400)
    await admin.act(played)
    const recorded = await match()
    assert.deepEqual(recorded.slots, slots)
    assert.equal(recorded.paired, true)
    assert.equal(recorded.cup, undefined)
    assert.deepEqual(recorded.answers, original.answers, 'missing replies stay missing')
    assert.deepEqual(recorded.rested, [])
    assert.equal(recorded.records.length, 1)
    assert.equal(recorded.records[0].actor, players[0])
    assert.equal(recorded.records[0].kind, 'manual')
    assert(await verifyRecords(recorded.records, (await board()).group.publicKey!))
    await admin.act({ ...played, slots: players.slice(0, 4) }, 400)
    await members[4].act({ type: 'score', game, score }, 400)
    await members[3].act({ type: 'score', game, score })
    const posted = await match()
    assert(!confirmed(posted, posted.review!.at))
    for (const member of members.slice(0, 3))
      await member.act({ type: 'approve', game, round: round(posted), change: false })
    assert(confirmed(await match(), posted.review!.at))
  } finally {
    h.db.close()
  }
})
test('recording missed replies never overrides an existing draw, full turnout, or a retired profile', async () => {
  const h = make()
  try {
    const { game, players, admin, match } = await setup(h, 4)
    const played = { type: 'played' as const, game, slots: players.slice(0, 4) }
    h.advance(4 * HOUR)
    await admin.act(played, 400)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    const before = await match()
    await admin.act({ type: 'retire', player: players[1] })
    await admin.act({ ...played, slots: players.slice(1) }, 400)
    assert.deepEqual((await match()).slots, before.slots)
  } finally {
    h.db.close()
  }
})
test('two linked courts can recover seven replies without using the same player twice', async () => {
  const h = make()
  try {
    const { game, players, admin, board } = await setup(h, 7, true)
    h.advance(6 * HOUR)
    const played = { type: 'played' as const, game, slots: players }
    await admin.act({ ...played, slots: players.slice(0, 4) }, 400)
    await admin.act({ ...played, slots: [...players.slice(0, 7), players[0]] }, 400)
    await admin.act(played)
    const g = (await board()).group
    assert.equal(g.games.length, 2)
    for (const m of g.games) {
      assert.deepEqual(m.slots, m.id === game ? players.slice(0, 4) : players.slice(4))
      assert(m.paired && m.session)
      assert.equal(m.records[0].kind, 'manual')
      assert(await verifyRecords(m.records, g.publicKey!))
    }
  } finally {
    h.db.close()
  }
})
for (const how of ['retire', 'erase', 'reply'] as const)
  test(how + ' after the start cannot promote a reserve in an unscored match', async () => {
    const h = make()
    try {
      const { game, players, members, admin, match } = await setup(h, 5)
      await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
      const before = await match()
      const seat = before.slots.find((p) => p !== players[0])!
      const index = players.indexOf(seat)
      h.advance(4 * HOUR)
      if (how === 'retire') await admin.act({ type: 'retire', player: seat })
      if (how === 'erase') await members[index].post({ op: 'eraseProfile', confirm: 'A' + index })
      if (how === 'reply') await members[index].act({ type: 'answer', game, yes: false }, 400)
      const after = await match()
      assert.deepEqual(after.slots, before.slots)
      assert.deepEqual(after.records, before.records)
      assert.deepEqual(after.waiting, before.waiting)
      if (how === 'erase') assert.equal(after.answers[seat], undefined)
    } finally {
      h.db.close()
    }
  })

test('the phone shows the fallback only to the organiser and does not let a spectator score', async () => {
  const h = make()
  try {
    const { game, players, members, admin } = await setup(h, 3)
    const mobile = async (n: number) =>
      view((await members[n].get()).board!).matches.find((x) => x.id === game)!
    assert.equal((await mobile(0)).canRecordLineup, undefined)
    h.advance(4 * HOUR)
    assert.equal((await mobile(0)).canRecordLineup, true)
    assert.equal((await mobile(1)).canRecordLineup, false)
    await admin.act({ type: 'played', game, slots: players.slice(1) })
    assert.equal((await mobile(0)).canScore, false)
    assert.equal((await mobile(0)).canRecordLineup, undefined)
    assert.equal((await mobile(1)).canScore, true)
    await admin.act({ type: 'score', game, score }, 400)
    await members[1].act({ type: 'score', game, score })
  } finally {
    h.db.close()
  }
})

test('an organiser fills a locked vacancy after play without a reroll or a fabricated reply', async () => {
  const h = make()
  try {
    const { game, players, admin, members, board, match } = await setup(h, 4)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    const original = await match()
    h.advance(4 * HOUR - 60000)
    const away = original.slots[0]
    await members[players.indexOf(away)].act({ type: 'answer', game, yes: false })
    const changed = await match()
    const slots = [players[4], ...original.slots.slice(1)]
    const action = { type: 'played' as const, game, slots }
    await admin.act(action, 400)
    h.advance(2 * HOUR)
    await members[3].act(action, 400)
    await admin.act({ ...action, slots: [...slots].reverse() }, 400)
    await admin.act(action)
    const result = await match()
    assert.deepEqual(result.slots, slots)
    assert.deepEqual(result.answers, changed.answers)
    assert.deepEqual(result.records.slice(0, -1), changed.records)
    assert.equal(result.records.at(-1)?.kind, 'replacement')
    assert(await verifyRecords(result.records, (await board()).group.publicKey!))
    await admin.act(action, 400)
    await members[4].act({ type: 'score', game, score })
    assert.deepEqual((await match()).review?.approved, [players[4]])
  } finally {
    h.db.close()
  }
})
