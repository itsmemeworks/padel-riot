import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shift, booking, HOUR, initial, type Score } from '../shared/model.js'
import { boardFor } from '../shared/play.js'
import { recap, seriesFor, comparison, place } from '../shared/match-story.js'
import { record, tips, leaderboard } from '../shared/stats.js'
import { data } from './host.js'
const people = ['aa', 'bb', 'cc', 'dd', 'ff', 'gg'].map((id) => ({ id, name: id.toUpperCase() }))
const straight: Score = {
  sets: [
    [6, 3],
    [6, 4],
  ],
  tiebreak: false,
  timed: false,
}
const reverse: Score = {
  ...straight,
  sets: [
    [3, 6],
    [4, 6],
  ],
}
const even: Score = {
  ...straight,
  sets: [
    [6, 3],
    [4, 6],
  ],
  timed: true,
}
function fixture(i: number, slots = ['aa', 'bb', 'cc', 'dd'], score?: Score) {
  const m = booking(
    'f' + i,
    {
      day: shift('2027-01-01', i),
      time: '20:00',
      minutes: 90,
      venue: 'Club',
      court: 'One',
      timeZone: 'Europe/London',
      link: '',
    },
    'aa',
  )
  Object.assign(m, { slots, paired: true, score })
  return m
}
test('series uses the exact four, pairs and chronology regardless of side, ignoring open disputes', () => {
  const m = fixture(5),
    at = m.starts
  const earlier = [
    fixture(1, ['dd', 'cc', 'aa', 'bb'], reverse),
    fixture(2, ['aa', 'cc', 'dd', 'bb'], reverse),
    fixture(3, undefined, even),
    fixture(4, undefined, reverse),
    fixture(6, undefined, straight),
  ]
  earlier[3].review = {
    at,
    by: 'aa',
    approved: [],
    change: { at, by: 'cc', score: straight, approved: [] },
  }
  assert.equal(seriesFor(m, [], at), undefined)
  assert.deepEqual(seriesFor(m, earlier, at), { a: 1, b: 0, draws: 1, chaser: 'B' })
  earlier[0].cancelled = true
  assert.deepEqual(seriesFor(m, earlier, at), { a: 0, b: 0, draws: 1, chaser: undefined })
  m.cancelled = true
  assert.equal(seriesFor(m, earlier, at), undefined)
})
test('picks stay sealed, ties share a place and a corrected result recomputes once', () => {
  const m = fixture(2),
    earlier = fixture(1, undefined, straight),
    later = fixture(3, undefined, straight)
  const g = initial('one', 'Court', people[0], data.settings)
  g.players = people
  g.games = [earlier, m, later]
  earlier.predictions = { aa: { winner: 1, sets: [0, 2] }, dd: { winner: 0, sets: [2, 1] } }
  later.predictions = { bb: { winner: 0, sets: [2, 0] } }
  m.predictions = {
    aa: { winner: 0, sets: [2, 0] },
    bb: { winner: 0, sets: [2, 0] },
    dd: { winner: 1, sets: [0, 2] },
    ff: { winner: 0, sets: [2, 1] },
  }
  assert.deepEqual(Object.keys(boardFor(g, 'aa', m.starts - 1).games[1].predictions), ['aa'])
  m.score = straight
  assert.equal(recap(m, g.games, people, m.starts - 1), undefined)
  m.review = { by: 'cc', at: m.starts, approved: [] }
  assert.equal(recap(m, g.games, people, m.starts + HOUR), undefined)
  const at = m.starts + 12 * HOUR
  const picks = recap(m, g.games, people, at)!
  assert.deepEqual(
    picks.map((p) => [p.id, p.best, p.before, p.after]),
    [
      ['aa', true, 2, 1],
      ['bb', true, undefined, 1],
      ['ff', false, undefined, 3],
      ['dd', false, 1, 3],
    ],
  )
  assert.equal(place(tips(people, [m]), 'aa'), 1)
  assert.equal(place(tips(people, [m]), 'bb'), 1)
  assert.equal(place(tips(people, [m]), 'gg'), undefined)
  m.score = reverse
  const updated = recap(m, g.games, people, at)
  assert.equal(updated?.[0].id, 'dd')
  assert.deepEqual(updated, recap(m, g.games, people, at))
  m.score = even
  assert.ok(recap(m, g.games, people, at)?.every((p) => !p.best))
  m.cancelled = true
  assert.equal(recap(m, g.games, people, at), undefined)
})
test('a provisional leader keeps the raw rate, points and a separate recent sample', () => {
  const games = Array.from({ length: 10 }, (_, i) => fixture(i, undefined, i === 0 ? reverse : straight))
  games.push(fixture(10, ['ff', 'gg', 'cc', 'dd'], straight))
  const rows = leaderboard(people, games)
  assert.equal(rows[0].id, 'ff')
  assert.equal(comparison(rows[0]).provisional, true)
  assert.equal(rows[0].points, 3)
  const regular = record(games, 'aa')
  assert.equal(regular.rate, 90)
  assert.equal(regular.points, 27)
  assert.deepEqual(comparison(regular), { size: 10, recent: 90, provisional: false })
  games.push(fixture(11, undefined, straight))
  assert.equal(comparison(record(games, 'aa')).recent, 100)
})

test('points are shared in the league while Cup picks retain their extra tie-breaks', () => {
  const rows = [
    { id: 'a', total: 3, points: 15, exact: 3, correct: 3 },
    { id: 'b', total: 5, points: 15, exact: 0, correct: 5 },
    { id: 'c', total: 6, points: 15, exact: 0, correct: 5 },
    { id: 'd', total: 0, points: 0, exact: 0, correct: 0 },
    { id: 'e', total: 1, points: 0, exact: 0, correct: 0 },
    { id: 'f', total: 2, points: 0, exact: 0, correct: 0 },
  ]
  assert.deepEqual(
    rows.map((x) => place(rows, x.id)),
    [1, 1, 1, undefined, 4, 4],
  )
  assert.deepEqual(
    rows.map((x) => place(rows, x.id, true)),
    [1, 2, 3, undefined, 4, 5],
  )
})
