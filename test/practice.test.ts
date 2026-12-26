import test from 'node:test'
import { equal, ok, throws, deepEqual } from 'node:assert/strict'
import { makeDemo } from '../shared/demo'
import { practiceGame } from '../shared/practice'
import { change } from '../shared/play'
const at = Date.UTC(2026, 1, 18, 15, 0)
test('opening examples use the real pick ledger and never change a booked four or a real squad', () => {
  for (const count of [4, 5, 8, 12, 16]) {
    const { group: g } = makeDemo(at, count)
    const me = g.players.at(-1)!.id
    const next = g.games.find((m) => m.id === 'next')
    const before = structuredClone(next)
    for (const kind of ['teams', 'rest'] as const) {
      if (kind === 'rest' && count < 5) {
        throws(() => practiceGame(g, me, kind, at))
        continue
      }
      const pick = practiceGame(g, me, kind, at)
      ok(pick.draw)
      equal(pick.draw.actor, me)
      equal(pick.draw.kind, kind === 'teams' ? 'shuffle' : 'lottery')
      equal(pick.draw.four.length, 4)
      const recorded = structuredClone(g.games)
      const again = practiceGame(g, g.owner, kind, at + 200)
      equal(again.saved, true)
      deepEqual(again.draw, pick.draw)
      deepEqual(g.games, recorded)
    }
    deepEqual(next, before)
    const score = practiceGame(g, me, 'score', at)
    const game = g.games.find((m) => m.id === score.game)!
    ok(game.starts < at && game.slots.includes(me) && game.paired)
    const live = { ...g, id: 'test-unsaved' }
    throws(() => practiceGame(live, me, 'teams', at))
    change(
      g,
      me,
      {
        type: 'score',
        game: game.id,
        score: {
          sets: [
            [6, 4],
            [6, 3],
          ],
          timed: false,
          tiebreak: false,
        },
      },
      at,
    )
    for (const id of game.slots)
      if (id !== me)
        change(g, id, { type: 'approve', game: game.id, round: game.review!.at, change: false }, at + 1)
    ok(game.review?.acceptedAt)
  }
})
