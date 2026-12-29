import assert from 'node:assert/strict'
import test from 'node:test'
import { exampleGroup, makeDemo } from '../shared/demo.js'
import { confirmed, due, history, localTime, type Board } from '../shared/model.js'
import { leaderboard, leagueTable, selectPeriod, type Period } from '../shared/stats.js'
import { leagueAnswers } from '../shared/season.js'
import { periodMenu } from '../src/period-menu.js'

const now = Date.parse('2026-12-31T21:30:00Z')
const read = (b: Board, at = b.now) => periodMenu({ ...b, now: at }, history(b.group, at))

function check(b: Board, at = b.now) {
  const menu = read(b, at)
  const g = b.group
  const yr = localTime(at, g.settings.timeZone).day.slice(0, 4)
  const past = [
    ...new Set(
      history(g, at)
        .map((m) => m.day.slice(0, 4))
        .filter((y) => y < yr),
    ),
  ]
    .sort()
    .reverse()
  const list: Period[] = ['all', 'year', '90', '30', ...(past as Period[])]
  assert.deepEqual([...menu.totals.keys()], list)
  for (const key of list) {
    const official = selectPeriod(g, key, at)
    assert.equal(menu.totals.get(key), official.length)
    const withReviews = selectPeriod(g, key, at, true)
    const reviews = withReviews.filter((m) => !confirmed(m, at))
    for (const include of [true, false]) {
      const result = menu.view(key, include)
      const games = include ? withReviews : official
      assert.equal(result.preview, include && reviews.length > 0)
      assert.deepEqual(result.checked, official)
      assert.deepEqual(result.games, games)
      assert.deepEqual(result.reviews, reviews)
      const members = g.players.filter((p) => !p.retired || games.some((m) => m.slots.includes(p.id)))
      const { ordered, places } = leagueTable(members)(leaderboard(members, games))
      assert.deepEqual(result.members, members)
      assert.deepEqual(result.rows, ordered)
      assert.deepEqual(result.places, places)
      assert.deepEqual(result.answers(), leagueAnswers(members, games, ordered, official))
    }
  }
}

test('period totals, official results, ties and the preview all use the same time zone', () => {
  for (const zone of ['Europe/Helsinki', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
    const b = makeDemo(now, 8, zone)
    const games = history(b.group, now)
    games[0].starts = games[1].starts
    games[2].cancelled = true
    b.group.players[6].retired = true
    for (const [i, year] of ['2022', '2024', '2025'].entries()) {
      const m = games[4 + i]
      m.day = year + '-11-02'
      m.starts = Date.parse(m.day + 'T20:00:00Z')
    }
    check(b)
    check(b, now + 24 * 3_600_000)
  }
})

test('a second visit keeps the current table and answers until its next scoring boundary', () => {
  const b = makeDemo(now, 4, 'UTC')
  const first = read(b)
  const snapshot = first.view('all', false)
  const again = read(b, now + 1_000)
  assert.equal(again, first)
  assert.equal(again.view('all', false), snapshot)
  assert.equal(again.view('all', false).answers(), snapshot.answers())
  assert.notEqual(first.view('30', false), snapshot)
  const pending = b.group.games.find((m) => m.id === 'review')!
  const deadline = due(pending)
  const before = read(b, deadline - 1)
  assert.ok(before.view('all', true).reviews.includes(pending))
  const after = read(b, deadline)
  assert.notEqual(before, after)
  assert.ok(after.view('all', false).checked.includes(pending))
  assert.ok(
    !read(b, deadline - 1)
      .view('all', false)
      .checked.includes(pending),
  )
  pending.review!.change = { by: b.me, score: pending.score!, at: now, approved: [b.me] }
  b.revision++
  check(b, deadline)
  assert.ok(!read(b, deadline).view('all', false).checked.includes(pending))
})

test('the period list expires at local midnight, a future start, a revision or a squad switch', () => {
  const b = makeDemo(now, 5, 'Europe/Helsinki')
  const boundary = Date.parse('2026-12-31T22:00:00Z')
  const game = history(b.group, now)[0]
  game.starts = boundary + 60000
  game.day = '2027-01-01'
  const old = read(b, boundary - 1)
  const next = read(b, boundary)
  assert.notEqual(next, old)
  assert.equal(next.totals.get('year'), 0)
  const kicked = read(b, game.starts)
  assert.notEqual(kicked, next)
  assert.equal(kicked.totals.get('year'), 1)
  b.revision++
  game.cancelled = true
  assert.equal(read(b, game.starts).totals.get('year'), 0)
  const empty = { ...b, group: exampleGroup(5, 'Europe/Helsinki') }
  check(empty)
  assert.equal(read(empty).view('all', true).preview, false)
})

test('a tie in start time keeps the original order when reviews are included', () => {
  const b = makeDemo(now, 5, 'Europe/Helsinki')
  const review = b.group.games.find((m) => m.id === 'review')!
  const accepted = history(b.group, now)[0]
  accepted.starts = review.starts
  accepted.day = review.day
  for (const games of [
    [review, accepted],
    [accepted, review],
  ]) {
    const match = { ...b, group: { ...b.group, games } }
    const menu = read(match)
    assert.deepEqual(menu.view('all', true).games, games)
    assert.deepEqual(menu.view('all', false).games, [accepted])
  }
})
