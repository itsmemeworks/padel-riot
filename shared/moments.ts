import { counts, type Score } from './model.js'

// The line on a card has to remain true if the score is corrected. In particular
// a third set after a 2–0 win is a spare set, and tie-break points aren't games.
export function resultMoment(score: Score) {
  const { sets, games, winner } = counts(score)
  const first = score.sets[0],
    total = games[0] + games[1]
  const decider =
    score.sets.length === 3 &&
    counts({ ...score, tiebreak: false, sets: score.sets.slice(0, 2) }).winner === -1
  const reason =
    winner === -1
      ? 'draw'
      : first[winner] < first[1 - winner]
        ? 'comeback'
        : score.tiebreak
          ? 'breaker'
          : decider
            ? 'decider'
            : score.sets.length === 2 && !score.timed && sets[winner] === 2
              ? 'straight'
              : score.timed
                ? 'timed'
                : 'final'
  return { winner, reason, total, sets } as const
}
export type Moment = ReturnType<typeof resultMoment>
