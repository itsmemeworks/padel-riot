import { test } from 'node:test'
import assert from 'node:assert/strict'
import { make } from './host.js'
import { verifyRecords, rotation } from '../shared/rotation.js'
import { HOUR } from '../shared/model.js'
const first = {
  day: '2026-11-05',
  time: '14:00',
  minutes: 90,
  venue: 'Harbour Club',
  court: 'West',
  link: 'https://app.playtomic.com/t/Example1',
  timeZone: 'Europe/London',
}
async function session(h: ReturnType<typeof make>, size = 9, mode: 'rotation' | 'lottery' = 'rotation') {
  const { admin, members } = await h.squad(size)
  const book = { type: 'book' as const, booking: first, secondCourt: 'East' }
  await admin.act({ ...book, secondCourt: 'WEST' }, 400)
  const game = (await admin.act(book)).game!
  await admin.act({ ...book, booking: { ...first, link: '' } }, 400)
  const clients: Record<string, typeof admin> = {}
  const lock = { type: 'lock' as const, mode, game, friendly: true }
  let eight = 0
  for (const c of members) {
    const reply = await c.act({ type: 'answer', game, yes: true })
    clients[reply.board!.me] = c
    if (Object.keys(clients).length === 7) await admin.act(lock, 400)
    if (Object.keys(clients).length === 8) eight = reply.board!.revision
  }
  if (size > 8) {
    await admin.act(lock, 409, eight)
    const unchanged = (await admin.get()).board!.group.games
    assert.equal(unchanged.length, 1)
    assert.equal(unchanged[0].slots.length, 0)
  }
  const group = async () => (await admin.get()).board!.group
  assert.equal((await group()).games.length, 1)
  await admin.act({ ...lock, friendly: false }, 400)
  await admin.act({ ...lock, mode: 'mix' }, 400)
  await admin.act(lock)
  const g = await group()
  const a = g.games.find((m) => m.id === game)!
  const b = g.games.find((m) => m.id !== game)!
  assert(a.session && b.session)
  assert.equal(a.session.other, b.id)
  assert.equal(b.session.other, a.id)
  assert.equal(new Set([...a.slots, ...b.slots]).size, 8)
  assert.equal(a.waiting.length, size - 8)
  assert.deepEqual(a.waiting, b.waiting)
  assert.deepEqual(a.answers, b.answers)
  assert.equal(
    rotation(g).reduce((sum, p) => sum + p.rests, 0),
    size - 8,
  )
  for (const m of [a, b]) assert(await verifyRecords(m.records, g.publicKey!))
  return { admin, a, b, clients, group }
}
test('two courts share one response and one seat on standby, with two separate signed draws', async () => {
  const h = make(':memory:', 9)
  try {
    const { admin, clients, group, a, b } = await session(h, 9, 'lottery')
    for (const m of [a, b]) await admin.act({ type: 'pair', game: m.id })
    const before = await group()
    const other = before.games.find((m) => m.id === b.id)!
    await clients[other.slots[1]].act({ type: 'answer', game: a.id, yes: false })
    const updated = await group()
    assert.equal(updated.games.flatMap((m) => m.waiting).length, 0)
    const changed = updated.games.find((m) => m.id === b.id)!
    assert.deepEqual(
      changed.slots,
      other.slots.map((id, i) => (i === 1 ? a.waiting[0] : id)),
    )
    assert.equal(changed.records.length, 3)
    assert(await verifyRecords(changed.records, updated.publicKey!))
    assert.equal(new Set(updated.games.flatMap((x) => x.slots)).size, 8)
    assert.equal(
      rotation(updated).reduce((s, p) => s + p.rests, 0),
      0,
    )
    assert.deepEqual(updated.games[0].answers, updated.games[1].answers)
    await admin.act({ type: 'pair', game: changed.id }, 400)
  } finally {
    h.db.close()
  }
})
test('separate scores, one cancellation and no duplicate Playtomic references', async () => {
  const h = make(':memory:', 9)
  try {
    const { admin, a, b, group, clients } = await session(h)
    const score = {
      sets: [
        [6, 4],
        [6, 1],
      ] as [number, number][],
      timed: false,
      tiebreak: false,
    }
    for (const m of [a, b]) await admin.act({ type: 'pair', game: m.id })
    h.advance(5 * HOUR)
    for (const m of [a, b]) await clients[m.slots[0]].act({ type: 'score', game: m.id, score })
    const saved = await group()
    await admin.act({ type: 'remove', game: a.id })
    const g = await group()
    const right = g.games.find((m) => m.id === b.id)!
    assert.deepEqual(right.score, score)
    assert.deepEqual(right.slots, saved.games.find((m) => m.id === b.id)!.slots)
    assert.equal(right.link, first.link)
    assert.equal(right.session, undefined)
    assert.equal(
      rotation(g).reduce((s, p) => s + p.rests, 0),
      1,
    )
    assert(await verifyRecords(right.records, g.publicKey!))
    await admin.act({ type: 'book', booking: { ...first, day: '2026-11-06' } }, 400)
  } finally {
    h.db.close()
  }
})

test('retiring a player processes the shared reply once and keeps predictions on the untouched court', async () => {
  const h = make(':memory:', 10)
  try {
    const { admin, a, b, group } = await session(h, 10)
    for (const court of [a, b]) {
      await admin.act({ type: 'pair', game: court.id })
      await admin.act({ type: 'predict', game: court.id, sets: [2, 1] })
    }
    const before = await group()
    const out = b.slots.find((p) => p !== before.owner)!
    await admin.act({ type: 'retire', player: out })
    const g = await group(),
      west = g.games.find((x) => x.id === a.id)!,
      east = g.games.find((x) => x.id === b.id)!
    assert.equal(new Set([...west.slots, ...east.slots]).size, 8)
    assert.equal(g.players.find((p) => p.id === out)?.retired, true)
    assert(!east.slots.includes(out))
    assert(east.slots.includes(a.waiting[0]))
    assert.equal(east.answers[out], false)
    assert.deepEqual(east.answers, west.answers)
    assert.deepEqual(west.predictions[before.owner]?.sets, [2, 1])
    assert.deepEqual(east.predictions, {})
    assert.deepEqual(west.slots, before.games.find((x) => x.id === a.id)!.slots)
    assert.equal(west.records.length, 2)
    assert.equal(east.records.length, 3)
    assert.equal(east.records[2].actor, g.owner)
    assert(await verifyRecords(east.records, g.publicKey!))
    assert.deepEqual(west.waiting, east.waiting)
    assert.equal(
      rotation(g).reduce((n, p) => n + p.rests, 0),
      1,
    )
  } finally {
    h.db.close()
  }
})
test('a player can erase their profile from two courts without a second replacement or a visible reply', async () => {
  const h = make(':memory:', 9)
  try {
    const { a, b, group, clients } = await session(h)
    const before = await group()
    const out = a.slots.find((p) => p !== before.owner)!
    await clients[out].post({
      op: 'eraseProfile',
      confirm: before.players.find((p) => p.id === out)!.name,
    })
    const g = await group()
    for (const m of g.games) {
      assert(!m.slots.includes(out))
      assert.equal(m.answers[out], undefined)
      assert.equal(m.waiting.length, 0)
    }
    assert.equal(g.games.find((m) => m.id === b.id)!.records.length, 1)
    assert.equal(g.games.find((m) => m.id === a.id)!.records.length, 2)
    assert.equal(new Set(g.games.flatMap((m) => m.slots)).size, 8)
  } finally {
    h.db.close()
  }
})
