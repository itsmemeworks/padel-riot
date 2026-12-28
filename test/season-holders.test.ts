import assert from 'node:assert/strict'
import test from 'node:test'
import { view } from '../server/mobile.js'
import { highlights } from '../shared/highlights.js'
import { HOUR, localTime, name, names } from '../shared/model.js'
import { recap } from '../shared/stats.js'
import { edition, facts } from '../src/wrapped-year.js'
import { yearCalls } from './season-calls.js'

const now = Date.parse('2026-12-16T10:00Z')
const periods = ['2026', '2026-11']

test('monthly and annual summaries share both the partnership and unbeaten run', () => {
  const board = yearCalls(now, true)
  const { group: g, me } = board
  for (const m of g.games.slice(3)) m.slots = ['p2', 'p3', me, 'p1']
  const pairs = [names(g, [me, 'p1']), names(g, ['p2', 'p3'])].sort()
  const players = [me, 'p1', 'p2', 'p3'].map((id) => name(g, id)).sort()
  const { wraps } = view(board, 0, 24, true).stats!
  for (const period of periods) {
    const summary = wraps.find((item) => item.period === period)!
    assert.equal(summary.pairWins, 3)
    assert.deepEqual(summary.pair.split(' · ').sort(), pairs)
    assert.equal(summary.run, 3)
    assert.deepEqual(summary.streak.split(', ').sort(), players)
  }
})

test('opponents with the same meeting count share the credit, including draws', () => {
  const { group: g, me } = yearCalls(now, true)
  for (const draws of [0, 1]) {
    if (draws) g.games[0].score = { sets: [[3, 3]], timed: true, tiebreak: false }
    for (const period of periods) {
      for (const id of [undefined, me]) {
        const count = id ? 2 : 4
        const book = edition(g, period, now, id)
        const match = book.chapters.find((c) => c.title === 'Frequent opponents')!
        assert.deepEqual(match.values, [6, draws, count])
        if (id) assert.equal(match.people[0], id)
        const page = facts(g, book, (p) => name(g, p), [], []).find((f) => f.key === 'rivals')!
        assert.equal(page.detail, `Meetings 6 · Draws ${draws} · ${count} pairs share the lead.`)
      }
    }
  }
})

test('the only two players to face each other every time keep their record', () => {
  const { group: g, me } = yearCalls(now, true)
  for (const m of g.games.slice(3)) {
    m.slots = [me, 'p4', 'p2', 'p5']
    m.rested = ['p1', 'p3']
  }
  for (const id of [undefined, me]) {
    const c = highlights(g, '2026', id, now).find((p) => p.title === 'Frequent opponents')!
    assert.deepEqual(c.people, [me, 'p2'])
    assert.deepEqual(c.values, [6, 0, 1])
    const page = facts(g, edition(g, '2026', now, id), (p) => name(g, p), [], []).find(
      (p) => p.key === 'rivals',
    )!
    assert.match(page.detail, /Nobody was across the net more|More than anybody/)
  }
})

test('personal summaries include bench predictions and skip results dated in the future', () => {
  const { group: g } = yearCalls(now, true)
  const starts = now + HOUR
  g.games.push({ ...g.games[0], id: 'later', starts, ...localTime(starts, g.settings.timeZone) })
  const group = recap(g, '2026', undefined, now)
  assert.equal(group.games.length, 6)
  const player = recap(g, '2026', 'p4', now)
  assert.equal(player.games.length, 0)
  assert.equal(player.best?.points, 15)
})

test('rounded rates do not decide a perfect season or an outright majority', () => {
  const { group: g, me } = yearCalls(now, false)
  const base = g.games[0]
  for (const [won, lost, drawn, rate, label] of [
    [200, 0, 0, 100, 'Every single one.'],
    [199, 1, 0, 100, 'You won most of them.'],
    [199, 0, 1, 100, 'You won most of them.'],
    [101, 100, 0, 50, 'You won most of them.'],
    [100, 99, 1, 50, 'You won some of them.'],
    [0, 0, 1, 0, 'Win rate'],
  ] as const) {
    g.games = Array.from({ length: won + lost + drawn }, (_, i) => {
      const starts = now - (i + 1) * 24 * HOUR
      return {
        ...base,
        id: 'rate-' + i,
        starts,
        ...localTime(starts, g.settings.timeZone),
        score: {
          sets: i < won ? [[6, 0]] : i < won + lost ? [[0, 6]] : [[3, 3]],
          tiebreak: false,
          timed: true,
        },
      }
    })
    const book = edition(g, '2026', now, me)
    const page = facts(g, book, (p) => name(g, p), [], []).find((f) => f.key === 'rate')!
    assert.equal(page.total, rate)
    assert.equal(page.heading, label)
  }
})
