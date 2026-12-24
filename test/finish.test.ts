import test from 'node:test'
import { view } from '../server/mobile.js'
import assert from 'node:assert/strict'
import { makeDemo } from '../shared/demo.js'
import { boardFor, change } from '../shared/play.js'
import { HOUR } from '../shared/model.js'
import { nextFinish, finishStats } from '../shared/finish.js'

const at = Date.UTC(2026, 11, 18, 19)
const score = {
  sets: [
    [6, 2],
    [6, 4],
  ] as [number, number][],
  tiebreak: false,
  timed: false,
}
function posted() {
  const { group: g } = makeDemo(at, 5)
  const m = g.games.find((x) => x.id === 'score')!
  change(g, m.slots[0], { type: 'score', game: m.id, score }, at)
  return { g, m }
}
test('a confirmed score belongs once to each of the four even with two devices', () => {
  const { g, m } = posted()
  const reveal = { type: 'revealResult' as const, game: m.id, round: at }
  assert.equal(nextFinish(g, m.slots[1], at), undefined)
  assert.equal(change(g, m.slots[0], reveal, at).unchanged, true)
  for (const p of m.slots.slice(1))
    change(g, p, { type: 'approve', game: m.id, round: at, change: false }, at + 1)
  assert.equal(nextFinish(g, 'p4', at + 5), undefined)
  assert.throws(() => change(g, 'p4', reveal, at + 5))
  for (const p of m.slots) {
    const view = boardFor(g, p, at + 5)
    const game = nextFinish(view, p, at + 5)!
    assert.equal(game.id, m.id)
    assert.equal(game.review?.reveal, undefined)
    assert.deepEqual(view.pendingResults, [m.id])
    assert.equal(boardFor(g, 'p4', at + 5).pendingResults, undefined)
    assert.equal(change(g, p, { ...reveal, round: at - 1 }, at + 5).unchanged, true)
    assert.equal(change(g, p, reveal, at + 5).game, m.id)
    assert.equal(change(g, p, reveal, at + 5).game, undefined)
    assert.equal(nextFinish(g, p, at + 6), undefined)
  }
})
test('a timeout is a confirmation, a challenge is not and a void never plays', () => {
  const { g, m } = posted()
  const after = at + 12 * HOUR
  assert.equal(nextFinish(g, 'p0', after - 1), undefined)
  assert.equal(nextFinish(g, 'p0', after), m)
  change(
    g,
    'p1',
    {
      type: 'suggest',
      game: m.id,
      round: at,
      score: {
        ...score,
        sets: [
          [1, 6],
          [2, 6],
        ],
      },
    },
    at + 1,
  )
  assert.equal(nextFinish(g, 'p0', after), undefined)
  for (const p of m.slots.filter((x) => x !== 'p1'))
    change(g, p, { type: 'approve', game: m.id, change: true, round: at + 1 }, after)
  assert.equal(finishStats(g, m, 'p0', after).result, 'L')
  assert.equal(finishStats(g, m, 'p1', after).result, 'W')
  assert.deepEqual(finishStats(g, m, 'p1', after).sets, ['6–1', '6–2'])
  assert.deepEqual(finishStats(g, m, 'p1', after).sides[0], m.slots.slice(2))
  m.cancelled = true
  assert.equal(nextFinish(g, 'p0', after), undefined)
})
test('the recap counts this result only, even after another match', () => {
  const { g, m } = posted()
  const past = [-3, -2, -1].map((n) => ({
    ...m,
    id: 'past' + n,
    starts: m.starts + n * 3600000,
    review: undefined,
    score: {
      ...score,
      sets: [
        [1, 6],
        [2, 6],
      ] as [number, number][],
    },
  }))
  const future = { ...past[0], starts: m.starts + 7200000, id: 'later' }
  g.games = [...past, m, future]
  const r = finishStats(g, m, 'p0', at + 12 * HOUR)
  assert.deepEqual(r.breaks.map((x) => x.id).sort(), m.slots.slice().sort())
  assert.equal(r.breaks.find((x) => x.id === 'p1')?.run, 3)
  assert.equal(r.breaks.find((x) => x.id === 'p0')?.run, -3)
  assert.ok(r.badges.length)
  assert.ok(r.badges.every((b) => b.game === m.id))
  assert.equal(nextFinish({ ...g, games: past }, 'p0', at), undefined)
})

test('a mobile player sees the same result and the same single-use receipt as a browser', () => {
  const { g, m } = posted()
  const base = makeDemo(at, 5)
  const onPhone = (me: string, now = at + 12 * HOUR) =>
    view({ ...base, group: boardFor(g, me, now), now, me }, 0, 1, false, true)
  assert.equal(onPhone('p0', at).finish, undefined)
  assert.equal(onPhone('p4').finish, undefined)
  const c = onPhone('p0')
  assert.equal(c.finish?.id, m.id)
  assert.equal(c.finish?.result, 'W')
  assert.deepEqual(c.finish?.sets, ['6–2', '6–4'])
  assert.deepEqual(c.finish?.sides, [m.slots.slice(0, 2), m.slots.slice(2)])
  assert.ok(c.matches.some((row) => row.id === m.id))
  assert.equal(onPhone('p1').finish?.result, 'L')
  change(g, 'p0', { type: 'revealResult', game: m.id, round: at }, at + 12 * HOUR)
  assert.equal(onPhone('p0').finish, undefined)
  assert.equal(nextFinish(g, 'p1', at + 12 * HOUR), m)
})

test('one catch-up claims all older results for just this player, with late confirmations still to come', () => {
  const { g, m } = posted()
  const plus = (days: number) => {
    const extra = structuredClone(m)
    extra.id = 'extra' + days
    extra.starts += days * 24 * HOUR
    extra.review!.at += days * 24 * HOUR
    g.games.push(extra)
    return extra
  }
  const three = plus(2),
    two = plus(1),
    later = plus(3)
  const now = at + 65 * HOUR
  const [me, other] = m.slots
  assert.equal(nextFinish(g, me, now)?.id, three.id)
  const claim = { type: 'revealResult' as const, game: three.id, round: three.review!.at }
  change(g, me, claim, now)
  assert.equal(nextFinish(g, me, now)?.id, undefined)
  assert.deepEqual(boardFor(g, me, now).pendingResults, [later.id])
  assert.equal(change(g, me, claim, now).unchanged, true)
  assert.equal(change(g, me, { ...claim, game: two.id, round: two.review!.at }, now).unchanged, true)
  assert.ok(boardFor(g, other, now).pendingResults?.includes(two.id))
  assert.equal(nextFinish(g, me, now + 24 * HOUR)?.id, later.id)
})
