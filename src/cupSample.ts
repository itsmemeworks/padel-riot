import { type Cup, type Game, type ID, type Score, counts } from '../shared/model'
import { cupLength, cupQuota, pairs } from '../shared/rotation'
import { cupRows, podium } from '../shared/stats'

// The third match is a timed draw.
const scores: Score['sets'][] = [
  [
    [6, 4],
    [6, 3],
  ],
  [
    [6, 7],
    [4, 6],
  ],
  [
    [6, 3],
    [3, 6],
  ],
  [
    [6, 4],
    [3, 6],
    [4, 6],
  ],
  [
    [6, 2],
    [7, 5],
  ],
  [
    [4, 6],
    [6, 4],
    [6, 2],
  ],
  [
    [3, 6],
    [4, 6],
  ],
]

// Only player IDs enter this example. No live squad, match history, writes or draw state.
export function cupSample(ids: readonly ID[], format: Cup['format'], step: number) {
  const roster = [...ids]
  const guests = new Map<ID, number>()
  while (roster.length < 4) {
    const number = guests.size + 1
    let id = 'open-' + number
    while (roster.includes(id)) id += '-'
    guests.set(id, number)
    roster.push(id)
  }
  const cup: Cup = { id: 'preview', title: '', roster, format, at: 0 }
  const total = cupLength(cup)
  const played = Math.max(0, Math.min(step, total))
  const games: Game[] = []
  // One full turn through the roster gives each player four appearances, including
  // odd squad sizes. Change the partnerships as well as the players on court.
  for (let i = 0; i < played; i++) {
    const first = i + Math.floor(i / roster.length)
    const four = [0, 1, 2, 3].map((k) => roster[(first + k) % roster.length])
    const slots = pairs(four)[i % 3]
    const sets = scores[i % scores.length]
    games.push({
      id: 'sample-' + i,
      cup: cup.id,
      by: slots[0],
      starts: i,
      day: '',
      time: '',
      minutes: 90,
      venue: '',
      court: '',
      link: '',
      paired: true,
      slots,
      answers: {},
      rested: [],
      waiting: [],
      records: [],
      predictions: {},
      reactions: {},
      score: { sets, timed: i % scores.length === 2, tiebreak: false },
    })
  }
  const rows = cupRows({ games }, cup, played)
  const leaders = played ? podium(rows).map((p) => p.id) : []
  const last = games[played - 1]
  const winner = last ? counts(last.score!).winner : -1
  const earned = (id: ID) => {
    if (!last) return 0
    const position = last.slots.indexOf(id)
    if (position === -1) return 0
    return winner === -1 ? 1 : Math.floor(position / 2) === winner ? 3 : 0
  }
  return { guests, roster, total, quota: cupQuota(cup), played, rows, leaders, last, earned, winner }
}
