import { makeDemo } from '../shared/demo.js'
import { type Game, history, HOUR, localTime } from '../shared/model.js'

// Three exact calls, five correct sides and five correct sides plus a miss
// all score fifteen. The last caller was watching from the bench.
export function yearCalls(now: number, tied: boolean) {
  const board = makeDemo(now, 6, 'Europe/London')
  const { group: g, me } = board
  const base = history(g, now)[0]
  const date = new Date(now)
  const month = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 10, 12)
  g.cups = []
  g.games = Array.from({ length: 6 }, (_, i): Game => {
    const starts = month + i * 24 * HOUR
    const predictions: Game['predictions'] = {}
    if (i < 3) predictions[me] = { winner: 1, sets: [0, 2] }
    if (tied) {
      if (i < 3) predictions.p1 = { winner: 0, sets: [2, 0] }
      if (i < 5) predictions.p2 = { winner: 0, sets: [2, 1] }
      predictions.p4 = i < 5 ? { winner: 0, sets: [2, 1] } : { winner: 1, sets: [0, 2] }
    }
    return {
      ...base,
      id: 'fixture-' + i,
      starts,
      ...localTime(starts, g.settings.timeZone),
      slots: [me, 'p1', 'p2', 'p3'],
      rested: ['p4', 'p5'],
      score: {
        sets: [
          [6, 4],
          [6, 4],
        ],
        tiebreak: false,
        timed: false,
      },
      review: undefined,
      predictions,
    }
  })
  return board
}
