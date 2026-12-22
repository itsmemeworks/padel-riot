import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shift, initial, booking, HOUR } from '../shared/model.js'
import { assign, lock, rotation, respond, verifyRecords } from '../shared/rotation.js'
import { make, data } from './host.js'

const first = {
  day: '2026-11-09',
  time: '19:30',
  minutes: 90,
  venue: 'West Wall',
  court: 'Court 8',
  link: '',
  timeZone: 'Europe/London',
}
function group() {
  const g = initial('example', 'Glass', { id: 'aa', name: 'Anne' }, data.settings)
  for (const id of ['bb', 'cc', 'dd', 'ee', 'ff', 'gg', 'hh']) {
    g.players.push({ id, name: id.toUpperCase() })
    g.order.push(id)
  }
  function book(day = g.games.length) {
    const m = booking('match' + g.games.length, { ...first, day: shift(first.day, day) }, g.owner)
    m.answers = Object.fromEntries(g.order.map((id) => [id, true]))
    g.games.push(m)
    return m
  }
  return { g, book }
}

test('eight volunteers form every pair and each opposition twice in 14 friendlies', () => {
  const { g, book } = group()
  for (let round = 0; round < 28; round++) {
    const m = book()
    const draw = lock(g, m, g.owner, 0, 'mix', true)
    assert.equal(draw.mix!.serial, round)
    assert.equal(m.paired, true)
    assert.equal(new Set([...m.slots, ...m.waiting]).size, 8)
    assert.throws(() => lock(g, m, g.owner, 1, 'lottery', true))
    assert.throws(() => assign(g, m, g.owner, 1))
  }
  for (const p of g.order) {
    assert.equal(g.games.filter((m) => m.slots.includes(p)).length, 14)
    assert.doesNotMatch(g.games.map((m) => (m.slots.includes(p) ? '✓' : '-')).join(''), /---/)
    const played = g.games.slice(0, 14).filter((m) => m.slots.includes(p))
    for (const q of g.order.filter((q) => q !== p)) {
      assert.equal(played.filter((m) => m.slots[m.slots.indexOf(p) ^ 1] === q).length, 1)
      assert.equal(
        played.filter(
          (m) =>
            m.slots.includes(q) &&
            Math.floor(m.slots.indexOf(p) / 2) !== Math.floor(m.slots.indexOf(q) / 2),
        ).length,
        2,
      )
    }
  }
})
test('withdrawal keeps three in place. Abandoned date reopens without disturbing locked dates or Cup slots', () => {
  const { g, book } = group()
  const fixtures = [book(), book(), book(), book(), book()]
  const [a, b, c, d, e] = fixtures
  for (const m of [a, b, c]) lock(g, m, g.owner, 0, 'mix', true)
  const saved = structuredClone(c)
  const original = [...a.slots]
  respond(g, a, a.slots[0], 1, false)
  assert.deepEqual(a.slots.slice(1), original.slice(1))
  assert.deepEqual(a.records[0].four, original)
  b.cancelled = true
  d.answers.cc = false
  assert.throws(() => lock(g, d, g.owner, 2, 'mix', true))
  d.answers.cc = true
  g.cups.push({ id: 'cup', title: 'Spring', at: 0, roster: [...g.order], format: 'mini' })
  assert.throws(() => lock(g, d, g.owner, 2, 'mix'))
  g.order.reverse()
  lock(g, d, g.owner, 2, 'mix', true)
  assert.deepEqual(d.slots, b.slots)
  assert.equal(d.cup, undefined)
  lock(g, e, g.owner, 3, 'mix', true)
  assert.equal(e.mix!.serial, 3)
  assert.deepEqual(c, saved)
})
test('close game counts only prior confirmed results, favours variety when new and preserves rotation', () => {
  const { g, book } = group()
  const makeResult = () => {
    const old = book()
    old.slots = ['aa', 'bb', 'cc', 'dd']
    old.paired = true
    old.score = {
      sets: [
        [6, 1],
        [6, 1],
      ],
      timed: false,
      tiebreak: false,
    }
    return old
  }
  for (let i = 0; i < 4; i++) makeResult()
  const waiting = makeResult()
  waiting.review = { by: 'aa', approved: ['aa'], at: waiting.starts + HOUR }
  makeResult().cancelled = true
  const fresh = () => {
    const m = book()
    m.slots = ['aa', 'bb', 'cc', 'dd']
    const before = rotation(g)
    assert.throws(() => assign(g, m, g.owner, waiting.starts + 2 * HOUR, 'bb', 'closer'))
    const r = assign(g, m, g.owner, waiting.starts + 2 * HOUR, undefined, 'closer')
    assert.deepEqual(before, rotation(g))
    assert.deepEqual(r.basis!.together, [0, 0])
    assert.equal(m.paired, true)
    assert.notEqual(m.slots[1], 'bb')
    assert.throws(() => assign(g, m, g.owner, 2))
    return r
  }
  const r = fresh()
  assert.equal(r.basis!.variety, true)
  assert.deepEqual(r.basis!.samples, [4, 4, 4, 4])
  waiting.review!.acceptedAt = waiting.starts + HOUR
  makeResult() // starts later than draw time
  assert.equal(fresh().basis!.variety, false)
})
test('signed social and close-game receipts survive storage and cover the explanation', async () => {
  const h = make()
  try {
    const { admin, members } = await h.squad(8)
    for (const day of [3, 1, 4]) {
      const game = (await admin.act({ type: 'book', booking: { ...first, day: shift(first.day, day) } }))
        .game!
      for (const c of members) await c.act({ type: 'answer', game, yes: true })
      const mode = day === 4 ? 'rotation' : 'mix'
      await admin.act({ type: 'lock', game, mode, friendly: true })
      if (day === 4) await admin.act({ type: 'pair', game, mode: 'closer' })
      const board = (await admin.get()).board!
      const m = board.group.games.find((m) => m.id === game)!
      assert(m.paired)
      assert.equal(board.latestDraw!.id, m.records.at(-1)!.id)
      assert(await verifyRecords(m.records, board.group.publicKey!))
      if (day === 4) m.records.at(-1)!.basis!.samples[0] = 9
      else {
        assert.equal(m.mix!.serial, day === 1 ? 1 : 0)
        m.records[0].mix!.serial++
      }
      assert.equal(await verifyRecords(m.records, board.group.publicKey!), false)
    }
  } finally {
    h.db.close()
  }
})
