import test from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo } from '../shared/demo.js'
import { history } from '../shared/model.js'
import { leaderboard, rankFrames } from '../shared/stats.js'

const now = Date.UTC(2026, 8, 11, 13)
for (const count of [4, 5, 8, 16]) {
  test(
    'every replay position matches the table after each game for ' +
      count +
      ' players including rest weeks',
    () => {
      const g = makeDemo(now, count).group
      const games = history(g, now)
      const frames = rankFrames(g.players, games)
      assert.equal(frames.length, games.length)
      const positions = new Map(g.players.map((p) => [p.id, [] as number[]]))
      frames.forEach((frame, index) => {
        const rows = leaderboard(g.players, games.slice(-(index + 1)))
        frame.forEach((r, j) => {
          const { id, total, wins, rate, setDiff, gameDiff } = rows[j]
          const played = positions.get(id)!
          const latest = played.at(-1)
          const rank = total ? j + 1 : 0
          if (rank) played.push(rank)
          const held = played.length - 1 - played.findLastIndex((k) => k !== rank)
          assert.deepEqual(r, {
            id,
            total,
            wins,
            rate,
            setDiff,
            gameDiff,
            rank,
            move: latest ? latest - rank : 0,
            held,
            best: played.length ? Math.min(...played) : 0,
            leads: played.filter((k) => k === 1).length,
          })
        })
      })
      assert.ok(frames[0].slice(0, 4).every((r) => r.rank > 0))
      assert.ok(frames[0].slice(4).every((r) => !r.rank && !r.best && !r.move && !r.held && !r.leads))
    },
  )
}
