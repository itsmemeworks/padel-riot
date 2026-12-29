import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo } from '../shared/demo.js'
import { history, shift, type Game } from '../shared/model.js'
import { seasonTargets } from '../shared/stats.js'

const now = Date.parse('2026-12-19T18:00:00Z')
test('each goal keeps its first fixture in a long run, including after an earlier correction', () => {
  const { group: g } = makeDemo(now, 4)
  const base = history(g, now)[0]
  const [a, b, c, d] = g.order
  g.cups = []
  function game(i: number): Game {
    const order = [b, c, d]
    const j = i % 3
    return {
      ...base,
      id: 'fixture-' + i,
      day: shift('2026-01-01', i),
      starts: Date.UTC(2026, 0, i + 1, 12),
      time: '12:00',
      minutes: 90,
      slots: [a, ...order.slice(j), ...order.slice(0, j)],
      rested: [],
      predictions: {},
      review: undefined,
      score: {
        sets:
          i === 100
            ? [
                [3, 6],
                [3, 6],
              ]
            : [
                [6, 3],
                [6, 3],
              ],
        timed: false,
        tiebreak: false,
      },
    }
  }
  g.games = Array.from({ length: 101 }, (_, i) => game(i))
  const awards = () => new Map(seasonTargets(g, now)(a).map((b) => [b.key, b]))
  const first = awards()
  for (const n of [1, 25, 100]) {
    const result = first.get('won-' + n)!
    assert.equal(result.count, 100)
    assert.equal(result.game, g.games[n - 1].id)
    assert.equal(result.day, g.games[n - 1].day)
  }
  for (const n of [3, 5, 6, 10]) {
    const run = first.get('winsRun-' + n)!
    assert.deepEqual([run.count, run.best, run.game], [n, 100, g.games[n - 1].id])
  }
  for (const key of ['mates-4', 'rivalPairs-6', 'everyDraw-12']) {
    const badge = first.get(key)!
    assert.deepEqual([badge.target, badge.game], [3, g.games[2].id])
  }
  assert.equal(first.get('hours-100')!.game, g.games[66].id)
  g.games[0].score = g.games[100].score
  const corrected = awards()
  assert.equal(corrected.get('won-25')!.game, g.games[25].id)
  assert.equal(corrected.get('won-100')!.game, undefined)
  assert.equal(corrected.get('won-100')!.best, 99)
  assert.equal(corrected.get('winsRun-5')!.best, 99)
  assert.equal(first.get('won-100')!.game, g.games[99].id)
})
