import test from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo } from '../shared/demo.js'
import { history } from '../shared/model.js'
import { currentRanks, leaderboard, leaguePlaces, rankFrames } from '../shared/stats.js'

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
      assert.deepEqual(currentRanks(g.players, games), frames.at(-1))
      const positions = new Map(g.players.map((p) => [p.id, [] as number[]]))
      frames.forEach((frame, index) => {
        const table = leaderboard(g.players, games.slice(-(index + 1)))
        const rows = [...table.filter((r) => r.total >= 5), ...table.filter((r) => r.total < 5)]
        frame.forEach((r, j) => {
          const { id, total, wins, rate, setDiff, gameDiff } = rows[j]
          const played = positions.get(id)!
          const latest = played.at(-1)
          const rank =
            total < 5
              ? 0
              : 1 +
                rows.findIndex(
                  (x) =>
                    x.total >= 5 &&
                    x.wins * total === wins * x.total &&
                    x.wins === wins &&
                    x.setDiff === setDiff &&
                    x.gameDiff === gameDiff,
                )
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
      assert.equal(frames[0].filter((r) => r.total === 1).length, 4)
      assert.ok(
        frames
          .slice(0, 4)
          .flat()
          .every((r) => !r.rank && !r.best && !r.move && !r.held && !r.leads),
      )
      assert.ok(frames.at(-1)!.some((r) => r.best === 1))
    },
  )
}

test('early wins and former players leave the settled places alone, even in a tie', () => {
  const g = makeDemo(now, 6).group
  const template = history(g, now)[0]
  const [a, b, c, d, newcomer, former] = g.players.map((p) => p.id)
  const win = (i: number, ...slots: string[]) => ({
    ...template,
    id: 'fixture' + i,
    starts: now - (20 - i) * 3600000,
    slots,
    score: {
      sets: [
        [6, 0],
        [6, 0],
      ] as [number, number][],
      timed: false,
      tiebreak: false,
    },
  })
  const settled = Array.from({ length: 5 }, (_, i) => win(i, a, b, c, d))
  const games = [...settled, win(5, newcomer, former, a, b)]
  const frames = rankFrames(g.players, games.slice().reverse())
  for (const f of frames.slice(4)) {
    assert.deepEqual(
      f.map((p) => p.id),
      [a, b, c, d, newcomer, former],
    )
    assert.deepEqual(
      f.map((p) => p.rank),
      [1, 1, 3, 3, 0, 0],
    )
    assert.ok(f.every((p) => !p.move))
  }
  assert.deepEqual(
    frames.at(-1)!.map((p) => p.held),
    [2, 2, 2, 2, 0, 0],
  )
  games.push(...Array.from({ length: 4 }, (_, i) => win(i + 6, former, newcomer, c, d)))
  g.players.find((p) => p.id === former)!.retired = true
  const last = rankFrames(g.players, games.reverse()).at(-1)!
  assert.deepEqual(
    last.map((p) => p.id),
    [newcomer, a, b, c, d, former],
  )
  assert.deepEqual(
    last.map((p) => p.rank),
    [1, 2, 2, 4, 4, 0],
  )
  assert.equal(last[5].wins, 5)
  assert.equal(last[5].best, 0)
  assert.equal(last[0].move, 0)
  assert.equal(last[1].move, -1)
})

test('league places use the exact fraction and every tie-break without changing the caller’s table', () => {
  const rows = [
    { id: 'a', wins: 51, total: 101, rate: 50, setDiff: -5, gameDiff: 0 },
    { id: 'b', wins: 90, total: 180, rate: 50, setDiff: 7, gameDiff: 0 },
    { id: 'c', wins: 30, total: 60, rate: 50, setDiff: 8, gameDiff: 0 },
    { id: 'd', wins: 30, total: 60, rate: 50, setDiff: 8, gameDiff: 0 },
    { id: 'e', wins: 30, total: 60, rate: 50, setDiff: 8, gameDiff: -1 },
    { id: 'f', wins: 30, total: 60, rate: 50, setDiff: 7, gameDiff: 1 },
    { id: 'g', wins: 4, total: 4, rate: 100, setDiff: 8, gameDiff: 1 },
    { id: 'h', wins: 5, total: 5, rate: 100, setDiff: 7, gameDiff: 1 },
    { id: 'i', wins: 6, total: 6, rate: 100, setDiff: 7, gameDiff: 1 },
  ]
  const roster = rows.slice(0, -1).map(({ id }) => ({ id, retired: id === 'h' }))
  const input = Object.freeze(rows.slice().reverse())
  const places = leaguePlaces(roster, input)
  assert.deepEqual(
    rows.map((r) => places.get(r.id)),
    [1, 2, 3, 3, 5, 6, undefined, undefined, undefined],
  )
})

test('players who draw level reclaim roster order without changing earlier frames', () => {
  const g = makeDemo(now, 4).group
  const template = history(g, now)[0]
  const slots = g.players.map((p) => p.id)
  const games = Array.from({ length: 6 }, (_, i) => {
    const set: [number, number] = i % 2 ? [6, 1] : [1, 6]
    return {
      ...template,
      id: 'level' + i,
      starts: now - (6 - i) * 86400000,
      slots,
      score: { sets: [set, set], timed: false, tiebreak: false },
    }
  }).reverse()
  const input = structuredClone({ players: g.players, games })
  const frames = rankFrames(g.players, games)
  assert.deepEqual(currentRanks(g.players, games), frames.at(-1))
  const [a, b, c, d] = slots
  assert.deepEqual(
    frames[4].map((p) => [p.id, p.rank, p.wins]),
    [
      [c, 1, 3],
      [d, 1, 3],
      [a, 3, 2],
      [b, 3, 2],
    ],
  )
  assert.deepEqual(
    frames[5].map((p) => [p.id, p.rank, p.move, p.held, p.leads]),
    [
      [a, 1, 2, 1, 1],
      [b, 1, 2, 1, 1],
      [c, 1, 0, 2, 2],
      [d, 1, 0, 2, 2],
    ],
  )
  assert.deepEqual({ players: g.players, games }, input)
})

test('the current standings match the full replay at every cut of the same history', () => {
  const g = makeDemo(now, 8).group
  const games = history(g, now).slice(0, 22)
  assert.equal(games.length, 22)
  g.players[3].retired = true
  games[0].starts = games[1].starts
  games[2].cancelled = true
  delete games[3].score
  games[4].score = {
    sets: [
      [6, 1],
      [1, 6],
    ],
    timed: true,
    tiebreak: false,
  }
  const start = structuredClone({ g, games })
  const simultaneous = [games[1], games[0], ...games.slice(2)]
  for (const source of [games, simultaneous]) {
    const frames = rankFrames(g.players, source)
    for (let count = 0; count <= source.length; count++) {
      const subset = source.slice(source.length - count)
      assert.deepEqual(currentRanks(g.players, subset), frames[count - 1] ?? [])
    }
  }
  assert.deepEqual(currentRanks([], games), [])
  assert.deepEqual({ g, games }, start)
})
