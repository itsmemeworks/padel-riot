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
  assert.deepEqual(c.finish?.slide, finishStats(g, m, 'p0', at + 12 * HOUR).slide)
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

test('the animated rows compare the all-time league immediately before and after this fixture', () => {
  const { g, m } = posted()
  const other = m.slots[2]
  const prev = [-3, -2, -1].map((n) => ({
    ...m,
    id: 'before' + n,
    starts: m.starts + n * HOUR,
    review: undefined,
  }))
  const later = {
    ...prev[0],
    id: 'later',
    starts: m.starts + 3 * HOUR,
    score: {
      ...score,
      sets: [
        [0, 6],
        [0, 6],
      ] as [number, number][],
    },
  }
  g.games = [m, later, ...prev]
  const now = at + 12 * HOUR
  const win = finishStats(g, m, m.slots[0], now).slide
  assert.equal(win.streak, 4)
  assert.equal(win.previous, 3)
  assert.equal(win.best, 4)
  assert.ok(win.rows.every((x) => x.from === x.to))
  assert.equal(win.rows.length, 4)
  assert.ok(win.rows.every((x) => x.before === x.after))
  assert.deepEqual(win.games, [12, 6])
  const loss = finishStats(g, m, other, now).slide
  assert.equal(loss.streak, -4)
  assert.deepEqual(loss.games, [6, 12])
  assert.equal(loss.wonSets, 0)
  assert.equal(loss.fromCup, false)
})

test('a debut has no invented previous position and a draw ends the run without a Cup claim', () => {
  const { g, m } = posted()
  const now = at + 12 * HOUR
  g.games = [m]
  const lone = finishStats(g, m, m.slots[0], now).slide
  assert.ok(lone.rows.every((x) => !x.from && x.before === null))
  const tied = {
    ...m,
    starts: m.starts + HOUR,
    id: 'level',
    review: undefined,
    score: {
      ...score,
      sets: [
        [6, 1],
        [1, 6],
      ] as [number, number][],
    },
  }
  g.games.push(tied)
  const d = finishStats(g, tied, m.slots[0], now)
  assert.equal(d.result, 'D')
  assert.equal(d.slide.previous, 1)
  assert.equal(d.slide.streak, 0)
  assert.equal(d.slide.fromCup, false)
  assert.equal(d.slide.wonSets, 1)
  assert.ok(d.slide.rows.every((x) => x.after === 50 || x.after === 0))
})

test('decider points stay off the comparison of games between the two pairs', () => {
  const { g, m } = posted()
  m.score = {
    sets: [
      [6, 4],
      [3, 6],
      [8, 10],
    ],
    timed: false,
    tiebreak: true,
  }
  const story = finishStats(g, m, m.slots[0], at + 12 * HOUR)
  assert.deepEqual(story.slide.games, [9, 10])
  assert.equal(story.slide.wonSets, 1)
  assert.equal(story.result, 'L')
})

test('a loss highlights only a real head-to-head lead that survived the result', () => {
  const { g, m } = posted()
  const now = at + 12 * HOUR
  const who = m.slots[2]
  const win = {
    ...m,
    review: undefined,
    score: {
      ...score,
      sets: [
        [1, 6],
        [1, 6],
      ] as [number, number][],
    },
  }
  g.games = [m, { ...win, id: 'a', starts: m.starts - HOUR }]
  assert.equal(finishStats(g, m, who, now).slide.lead, undefined)
  g.games.push({ ...win, id: 'b', starts: m.starts - 2 * HOUR })
  assert.deepEqual(finishStats(g, m, who, now).slide.lead, { id: m.slots[0], wins: 2, losses: 1 })
})

test('a requested result can be replayed by its four players after claim, never from a summary or import', () => {
  const { g, m } = posted()
  const now = at + 12 * HOUR
  const base = makeDemo(at, 5)
  const again = (me: string, focus = true, rich = true) =>
    view(
      {
        ...base,
        group: boardFor(g, me, now),
        now,
        me,
        detail: focus ? m.id : undefined,
      },
      0,
      1,
      false,
      rich,
    ).matches.find((x) => x.id === m.id)?.resultReplay
  change(g, 'p0', { type: 'revealResult', game: m.id, round: at }, now)
  assert.equal(again('p0')?.result, 'W')
  assert.equal(again('p1')?.result, 'L')
  assert.equal(again('p0')?.more, 0)
  assert.equal(again('p4'), undefined)
  assert.equal(again('p0', false), undefined)
  assert.equal(again('p0', true, false), undefined)
  m.imported = true
  assert.equal(again('p0'), undefined)
})

test('the recap keeps unique animation lanes but only shows earned, shared places', () => {
  const { g, m } = posted()
  const now = at + 12 * HOUR
  const previous = Array.from({ length: 5 }, (_, i) => ({
    ...m,
    id: 'prior' + i,
    starts: m.starts - (6 - i) * HOUR,
    review: undefined,
  }))
  for (const n of [0, 3, 4, 5]) {
    g.games = [...previous.slice(0, n), m]
    const { slide, movers } = finishStats(g, m, m.slots[0], now)
    const places = [1, 1, 3, 3]
    const none = [0, 0, 0, 0]
    assert.deepEqual(
      slide.rows.map((r) => r.to),
      [1, 2, 3, 4],
    )
    assert.deepEqual(
      slide.rows.map((r) => r.placeBefore),
      n >= 5 ? places : none,
    )
    assert.deepEqual(
      slide.rows.map((r) => r.placeAfter),
      n >= 4 ? places : none,
    )
    assert.deepEqual(movers, [])
  }
})
