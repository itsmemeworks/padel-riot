import assert from 'node:assert/strict'
import test from 'node:test'
import { parseScore } from '../shared/csv.js'
import { makeDemo } from '../shared/demo.js'
import { HOUR, confirmed, due, history } from '../shared/model.js'
import { boardFor, change, round } from '../shared/play.js'
import { make } from './host.js'

const at = Date.UTC(2026, 10, 11, 19)
const first = parseScore('6–4 6–3')
const other = parseScore('4–6 3–6')
const third = parseScore('6–4 6–2')

function review() {
  const { group: g } = makeDemo(at, 5)
  const m = g.games.find((x) => x.id === 'score')!
  const [one, two, three, four] = m.slots
  const fifth = g.players.find((p) => !m.slots.includes(p.id))!.id
  const game = m.id
  change(g, one, { type: 'score', game, score: first }, at)
  const vote = (who: string, alternate: boolean, when = at, version = round(m)) =>
    change(g, who, { type: 'approve', game, round: version, change: alternate }, when)
  const offer = (who: string, score = other, when = at, version = round(m)) =>
    change(g, who, { type: 'suggest', game, score, round: version }, when)
  return { g, m, one, two, three, four, fifth, vote, offer }
}

test('the author of a correction moves alone and can choose the original again', () => {
  const { g, m, one, two, three, four, offer, vote } = review()
  vote(two, false)
  vote(three, false)
  offer(two)
  assert.deepEqual(m.review!.approved, [one, three])
  assert.deepEqual(m.review!.change!.approved, [two])
  assert.equal(round(m), at + 1)
  const client = boardFor(g, four, at + 1).games.find((x) => x.id === m.id)!
  assert.deepEqual(client.review!.approved, [one, three])
  vote(two, false)
  vote(two, false)
  assert.deepEqual(m.review!.approved, [one, three, two])
  assert.deepEqual(m.review!.change!.approved, [])
  assert.ok(!confirmed(m, at + 24 * HOUR))
  vote(four, false, at + 24 * HOUR)
  assert.deepEqual(m.score, first)
  assert.deepEqual(m.review!.approved, [one, three, two, four])
  assert.equal(m.review!.change, undefined)
  assert.equal(m.review!.acceptedAt, at + 24 * HOUR)
  assert.throws(() => offer(one, third, at + 25 * HOUR), /already confirmed/)
  assert.throws(() => vote(two, true, at + 25 * HOUR), /already confirmed/)
})

test('replacing a proposal clears only that proposal and moves its new author', () => {
  const { m, one, two, three, four, offer, vote } = review()
  vote(two, false)
  offer(three)
  const old = round(m)
  vote(four, true)
  assert.deepEqual(m.review!.change!.approved, [three, four])
  offer(two, third)
  assert.equal(round(m), old + 1)
  assert.deepEqual(m.review!.approved, [one])
  assert.deepEqual(m.review!.change!.approved, [two])
  const snapshot = structuredClone(m.review)
  assert.throws(() => vote(three, true, at, old), /newer review/)
  assert.throws(() => offer(four, other, at, old), /newer review/)
  assert.throws(() => offer(four, first), /already on the table/)
  assert.throws(() => offer(four, third), /already on the table/)
  assert.deepEqual(m.review, snapshot)
  vote(four, true)
  vote(two, false)
  offer(four, other)
  assert.deepEqual(m.review!.approved, [one, two])
  assert.deepEqual(m.review!.change!.approved, [four])
  for (const who of [one, two, three]) vote(who, true, at + 1)
  assert.deepEqual(m.score, other)
  assert.deepEqual(m.review!.approved, [four, one, two, three])
  assert.equal(m.review!.change, undefined)
})

test('the twelve-hour boundary, absent voters and retired players keep their original rules', () => {
  const { g, m, one, two, three, four, fifth, offer, vote } = review()
  const close = at + 12 * HOUR
  assert.equal(due(m), close)
  assert.throws(() => offer(fifth), /four players/)
  assert.throws(() => vote(fifth, false), /four players/)
  assert.throws(() => vote(two, true), /no correction/)
  assert.equal(confirmed(m, close - 1), false)
  assert.equal(confirmed(m, close), true)
  assert.throws(() => offer(two, other, close), /already confirmed/)
  assert.throws(() => vote(two, false, close), /already confirmed/)
  offer(three, other, close - 1)
  assert.deepEqual(m.review!.approved, [one])
  assert.equal(confirmed(m, close), false)
  assert.equal(confirmed(m, close + 31 * 24 * HOUR), false)
  g.players.find((p) => p.id === four)!.retired = true
  assert.throws(() => vote(four, true, close), /Rejoin/)
  vote(two, false, close)
  assert.equal(confirmed(m, close), false)
  vote(three, false, close + 1)
  assert.deepEqual(m.review!.approved, [one, two, three])
  assert.equal(confirmed(m, close + 1), true)
  assert.equal(history(g, close + 1).filter((x) => x.id === m.id).length, 1)
})

test('two devices reading the same revision can agree without losing a vote across a correction', async () => {
  const h = make()
  try {
    const { admin, members } = await h.squad(4)
    const booking = {
      day: '2026-11-05',
      time: '14:00',
      minutes: 90,
      venue: 'Harbour',
      court: 'One',
      link: '',
    }
    const game = (await admin.act({ type: 'book', booking })).game!
    for (const p of members) await p.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    h.advance(5 * HOUR)
    await admin.act({ type: 'score', game, score: first })
    const read = async () => (await admin.get()).board!
    const board = await read()
    const ids = await Promise.all(members.map(async (p) => (await p.get()).board!.me))
    const initial = round(board.group.games[0])
    const approve = { type: 'approve' as const, game, round: initial, change: false }
    await Promise.all(members.slice(1, 3).map((c) => c.act(approve, 200, board.revision)))
    await members[3].act({ type: 'suggest', game, score: other, round: initial }, 200, board.revision)
    const open = (await read()).group.games[0]
    assert.deepEqual(new Set(open.review!.approved), new Set(ids.slice(0, 3)))
    assert.deepEqual(open.review!.change!.approved, [ids[3]])
    const stale = await members[3].act(approve, 400, board.revision)
    assert.match(stale.error!, /newer review/)
    await members[3].act({ ...approve, round: round(open) })
    const result = await read()
    assert.ok(confirmed(result.group.games[0], result.now))
    assert.deepEqual(result.group.games[0].score, first)
    assert.deepEqual(new Set(result.group.games[0].review!.approved), new Set(ids))
    assert.equal(result.group.notices.filter((n) => n.title === 'Score confirmed').length, 1)
  } finally {
    h.db.close()
  }
})
