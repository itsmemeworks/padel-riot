import assert from 'node:assert/strict'
import test from 'node:test'
import { makeDemo } from '../shared/demo.js'
import { history, type Game } from '../shared/model.js'
import { leaderboard, duos, record, carry, tips } from '../shared/stats.js'
import { leagueAnswers, pairTable } from '../shared/season.js'

const now = Date.UTC(2026, 11, 14, 18)
for (const n of [4, 5, 8, 16]) {
  test('one meeting table agrees with each individual history for ' + n + ' players', () => {
    const g = makeDemo(now, n).group
    const games = history(g, now)
    // Include equal kickoffs, cancelled games, unanswered bookings and a late correction.
    games[0].starts = games[1].starts
    games[2].cancelled = true
    games[3].score = undefined
    games[4].score = {
      sets: [
        [6, 1],
        [1, 6],
      ],
      tiebreak: false,
      timed: true,
    }
    const roster = g.players.slice().reverse()
    const table = pairTable(roster, games)
    const expected = duos(roster, games)
    const brief = ['id', 'partner', 'wins', 'losses', 'total', 'rate', 'gameDiff'] as const
    assert.deepEqual(
      table.pairs.map((r) => brief.map((k) => r[k])),
      expected.map((r) => brief.map((k) => r[k])),
    )
    assert.deepEqual(pairTable(roster, games, false).pairs, table.pairs)
    for (const { id } of roster)
      for (const { id: other } of roster) {
        if (id === other) continue
        const line = table.against(id, other)
        const old = record(games, id, other, 'against')
        for (const k of [
          'wins',
          'losses',
          'draws',
          'total',
          'setsFor',
          'setsAgainst',
          'gamesFor',
          'gamesAgainst',
          'form',
        ] as const) {
          assert.deepEqual(line[k], old[k], [n, id, other, k].join(' '))
        }
      }
    const rows = leaderboard(roster, games)
    const result = leagueAnswers(roster, games, rows, games)
    assert.deepEqual(
      result.tips,
      tips(roster, games).filter((x) => x.total),
    )
    for (const { a, b, carrier, liftA, liftB } of result.lifts) {
      const expected = carry(games, a.id, b.id)
      assert.deepEqual([carrier, liftA, liftB], [expected.carrier, expected.liftA, expected.liftB])
    }
  })
}

test('the league opens on established pairs and keeps all equal rivals and winning runs', () => {
  const g = makeDemo(now, 6).group
  const [a, b, c, d, e, f] = g.players.map((p) => p.id)
  const template = history(g, now)[0]
  const game = (i: number, slots: string[], reverse = false): Game => ({
    ...template,
    id: 'fixture' + i,
    slots,
    starts: now - (100 - i) * 3600000,
    predictions: {},
    score: {
      sets: reverse
        ? [
            [1, 6],
            [2, 6],
          ]
        : [
            [6, 1],
            [6, 2],
          ],
      timed: false,
      tiebreak: false,
    },
  })
  const games = Array.from({ length: 12 }, (_, i) => game(i, [a, b, c, d], Math.floor(i / 3) % 2 === 1))
  const answer = () => leagueAnswers(g.players, games, leaderboard(g.players, games), games)
  const tied = answer()
  assert.deepEqual(
    tied.rivals.map((r) => [r.wins, r.losses]),
    [
      [6, 6],
      [6, 6],
      [6, 6],
      [6, 6],
    ],
  )
  assert.deepEqual(
    tied.pairs.map((r) => [r.id, r.partner]),
    [
      [a, b],
      [c, d],
    ],
  )
  assert.deepEqual(
    tied.runs.map((r) => r.peak),
    [3, 3, 3, 3],
  )
  assert.deepEqual(tied.tips, [])
  games.push(...Array.from({ length: 4 }, (_, i) => game(i + 12, [e, f, a, c])))
  const early = answer()
  assert.ok(early.pairs.every((r) => r.id !== e && r.partner !== f))
  assert.ok(early.rivals.every((r) => r.total >= 5))
  games.push(game(16, [e, f, a, c]))
  assert.deepEqual(
    answer().pairs.map((p) => [p.id, p.partner, p.wins]),
    [
      [e, f, 5],
      [a, b, 6],
      [c, d, 6],
      [a, c, 0],
    ],
  )
  g.players.find((p) => p.id === e)!.retired = true
  assert.deepEqual(
    answer().pairs.map((p) => [p.id, p.partner, p.wins]),
    [
      [a, b, 6],
      [c, d, 6],
      [a, c, 0],
    ],
  )
  assert.ok(answer().rivals.every((r) => r.id !== e && r.other !== e))
})
