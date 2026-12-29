import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo, simulateCup } from '../shared/demo.js'
import { change } from '../shared/play.js'
import { history, due } from '../shared/model.js'
import {
  seasonTargets,
  selectPeriod,
  targets,
  predictPoints,
  tips,
  type Period,
} from '../shared/stats.js'
import { attendance } from '../shared/season.js'
import { season } from '../server/season.js'

const now = Date.parse('2026-12-19T18:00:00Z')
test('one squad replay and individual badge records agree through clock changes, title wins and edits', () => {
  for (const n of [4, 6, 16]) {
    const { group: g } = makeDemo(now, n, 'Europe/Helsinki')
    const check = (at: number) => {
      const all = seasonTargets(g, at)
      for (const id of g.order) assert.deepEqual(all(id), targets(g, id, at))
    }
    const pending = g.games.find((m) => m.id === 'review')!
    check(due(pending) - 1)
    check(due(pending))
    change(g, g.owner, { type: 'cup', format: 'mini', title: 'Snow' }, now)
    simulateCup(g, now, true)
    check(now)
    const games = history(g, now)
    games[8].cancelled = true
    games[13].score = {
      sets: [
        [6, 1],
        [2, 6],
        [8, 10],
      ],
      timed: false,
      tiebreak: true,
    }
    g.players.at(-1)!.retired = true
    check(now)
  }
})

test('a partner run can fall below another live run while cumulative records keep their best', () => {
  const { group: g } = makeDemo(now, 5)
  const games = history(g, now).slice(0, 6).reverse()
  g.games = games
  for (const [i, m] of games.entries()) {
    m.slots = ['p0', i < 2 ? 'p1' : 'p2', 'p3', 'p4']
    m.score = {
      sets:
        i === 5
          ? [
              [1, 6],
              [4, 6],
            ]
          : [
              [6, 4],
              [6, 1],
            ],
      timed: false,
      tiebreak: false,
    }
    delete m.review
  }
  const badges = seasonTargets(g, now)('p0')
  const run = badges.find((t) => t.key === 'duoRun-5')!
  const wins = badges.find((t) => t.key === 'duo-10')!
  assert.deepEqual([run.count, run.best, run.partner], [2, 3, 'p1'])
  assert.deepEqual([wins.count, wins.best, wins.partner], [3, 3, 'p2'])
  assert.equal(badges.find((t) => t.key === 'nemesis-15')!.count, 5)
})

test('the compact season uses the same attendance as the player page for each period', () => {
  const b = makeDemo(now, 8, 'Europe/Stockholm')
  const g = b.group
  const [a, m, removed] = history(g, now)
  a.session = { other: m.id, label: 'Two', lead: true }
  m.session = { other: a.id, label: 'One', lead: false }
  m.day = a.day
  m.starts = a.starts
  a.slots = ['p0', 'p1', 'p2', 'p3']
  m.slots = ['p3', 'p4', 'p2', 'p1']
  a.rested = ['p5']
  m.rested = []
  a.answers = { p5: true, p6: false }
  m.answers = { p5: false, p6: false }
  removed.cancelled = true
  g.players[4].retired = true
  b.away = { p7: { all: 19 } }
  const result = season(b, targets(g, b.me, now))
  for (const [period, visits] of Object.entries(result.visits)) {
    const games = selectPeriod(g, period as Period, now)
    for (const [i, p] of result.roster.entries()) {
      const expected = attendance(games, p.id)
      if (p.id === 'p7' && period === 'all') expected.away = 19
      assert.deepEqual(visits[i], expected)
    }
  }
})

test('a forecast table agrees with each individual call, including shared ties and the bench', () => {
  for (const size of [4, 7, 16]) {
    const { group: g } = makeDemo(now, size)
    const games = history(g, now)
    for (const [i, m] of games.entries()) {
      m.predictions = {}
      m.rested = []
      for (const [j, id] of g.order.slice().reverse().entries()) {
        if (j % 5 === 0 || (i + j) % 3 === 0) continue
        m.predictions[id] = { winner: i % 3 === 0 ? 2 : j % 2 === 0 ? 1 : 0, sets: [2, i % 2] }
        if (!m.slots.includes(id) && i % 4 !== 0) m.rested.push(id)
      }
      m.predictions.former = { winner: 1, sets: [0, 2] }
    }
    const list = [...games, { ...games[0], score: undefined }]
    for (const reserve of [false, true]) {
      const expected = g.players
        .map(({ id }) => {
          const calls = list.filter(
            (m) => m.score && m.predictions[id] && (!reserve || m.rested.includes(id)),
          )
          const values = calls.map((m) => predictPoints(m, m.predictions[id]))
          return {
            id,
            total: calls.length,
            correct: values.filter((x) => x > 0).length,
            exact: values.filter((x) => x === 5).length,
            points: values.reduce((a, b) => a + b, 0),
          }
        })
        .sort((a, b) => b.points - a.points || b.exact - a.exact || a.total - b.total)
      assert.deepEqual(tips(g.players, list, reserve), expected)
    }
  }
})

test('all calls on a scorecard share one tally and stay sealed until the result is due', () => {
  const b = makeDemo(now, 16)
  const g = b.group
  const m = history(g, now)[0]
  g.games = [m]
  g.cups = []
  delete m.cup
  delete m.review
  const score = m.score!
  const sets = score.sets
  const goals = targets(g, b.me, now)
  let reads = 0
  Object.defineProperty(score, 'sets', {
    get() {
      reads++
      return sets
    },
  })
  const read = (count: number) => {
    m.predictions = {}
    for (const [i, id] of g.order.slice(0, count).reverse().entries()) {
      m.predictions[id] = i % 2 ? { winner: 0, sets: [2, 1] } : { winner: 1, sets: [0, 2] }
    }
    reads = 0
    const result = season(b, goals).results[0]
    return { result, reads }
  }
  const one = read(1)
  const all = read(16)
  assert.equal(all.result.tips!.length, 16)
  assert.deepEqual(
    all.result.tips,
    Object.entries(m.predictions).map(([id, pick]) => [
      g.players.findIndex((p) => p.id === id),
      predictPoints(m, pick),
      Number(m.rested.includes(id)),
    ]),
  )
  assert.deepEqual(all.result.call, m.predictions[b.me].sets)
  assert.equal(all.reads, one.reads)
  m.review = { by: b.me, at: now, approved: [b.me] }
  const pending = season(b, goals).results[0]
  assert.equal(pending.pending, true)
  assert.equal(pending.tips, undefined)
  assert.equal(pending.call, undefined)
  const released = season({ ...b, now: due(m) }, goals).results[0]
  assert.deepEqual(released.tips, all.result.tips)
  assert.deepEqual(released.call, all.result.call)
})
