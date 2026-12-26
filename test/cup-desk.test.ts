import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo, simulateCup } from '../shared/demo.js'
import { change } from '../shared/play.js'
import { cupDays, replayTable, seasonPace } from '../shared/cup-desk.js'
import { cupGames } from '../shared/rotation.js'
import { cupStory } from '../shared/cup-race.js'
import { cupRows } from '../shared/stats.js'
const at = Date.parse('2026-12-23T21:00:00Z')
test('Cup desk uses every appearance, keeps the real table intact and never ranks a newcomer', () => {
  for (const size of [4, 5, 8, 16])
    for (const format of ['mini', 'full'] as const) {
      const { group: g, me } = makeDemo(at, size)
      change(g, me, { type: 'cup', format, title: 'January Night' }, at)
      const c = g.cups[0]
      const fresh = cupDays(g, c, at)
      assert.equal(fresh.played, 0)
      assert.ok(fresh.rows.every((r) => r.place === null && r.marks.length === 0))
      simulateCup(g, at)
      const desk = cupDays(g, c, at)
      assert.equal(desk.played, 1)
      assert.equal(desk.rows.filter((r) => r.place !== null).length, 4)
      assert.equal(desk.rows.filter((r) => r.place !== null && r.place === 1).length, 2)
      const preview = cupStory(g, c, at)!.preview!
      const original = JSON.stringify({ desk, g })
      for (const n of [0, 1, 2]) {
        const chart = replayTable(desk, preview, n)
        assert.deepEqual(
          chart.rows.filter((r) => r.place === 1).map((r) => r.id),
          preview.scenarios[n].leaders,
        )
        assert.equal(chart.played, 2)
        assert.equal(
          chart.rows.reduce((a, r) => a + r.total, 0),
          8,
        )
        assert.ok(
          chart.rows.every((r) => r.total === r.marks.length && r.points === r.wins * 3 + r.draws),
        )
        assert.equal(JSON.stringify({ desk, g }), original)
      }
      simulateCup(g, at, true)
      const complete = cupDays(g, c, at)
      assert.equal(complete.played, cupGames(g, c).length)
      assert.deepEqual(
        complete.rows.map((r) => r.points),
        cupRows(g, c, at).map((r) => r.points),
      )
      assert.ok(complete.rows.every((r) => r.marks.length === (format === 'full' ? 12 : 4)))
      assert.deepEqual(complete.out, [])
    }
})
test('pace ignores reviews, cancellations, future play and everything older than eight weeks', () => {
  const { group: g } = makeDemo(at, 5)
  const before = g.games.find((m) => m.score && !m.review)!
  assert.ok(before)
  const week = 7 * 86400000
  const keep = { ...before, starts: at - week }
  assert.equal(
    seasonPace(
      [
        keep,
        { ...keep, cancelled: true },
        { ...keep, starts: at - 8 * week - 1 },
        { ...keep, starts: at + 1 },
        { ...keep, score: undefined },
      ],
      at,
      5,
    ),
    40,
  )
  assert.equal(seasonPace([], at, 8), undefined)
})
