// The Thursday Club, as the website tells it. Every number comes from the
// same 96 fictional matches as the playable demo.
import { duos, leaderboard, tips } from '../../shared/stats.js'
import { club } from '../siteSamples'

export const NAMES = ['maya', 'finn', 'jay', 'ruby', 'liv', 'nico', 'zoe', 'max'] as const
export type Name = (typeof NAMES)[number]
export type Pair = [Name, Name]
export type Teams = [Pair, Pair]
export type SetScore = [number, number]
export type Tally = [won: number, played: number]

const byId = new Map(club.players.map((p) => [p.id, p.name.toLowerCase() as Name]))
export const idOf = (name: Name) => 'p' + NAMES.indexOf(name)
export const nameOf = (id: string) => byId.get(id)!
export const memberOf = (name: Name) => club.players[NAMES.indexOf(name)]
export const label = (name: Name) => name[0].toUpperCase() + name.slice(1)
export const pairLabel = ([a, b]: readonly Name[]) => label(a) + ' & ' + label(b)
const pairKey = (a: Name, b: Name) => [a, b].sort().join('-')

export type SeasonMatch = { teams: Teams; winner: 0 | 1; day: string }
/** Oldest first. */
export const SEASON: SeasonMatch[] = [...club.games].reverse().map((m) => {
  const [a, b, c, d] = m.slots.map(nameOf)
  const sets = m.score!.sets
  const won = sets.filter(([x, y]) => x > y).length
  return {
    teams: [
      [a, b],
      [c, d],
    ],
    winner: won * 2 > sets.length ? 0 : 1,
    day: m.day,
  }
})

const zero = () => Object.fromEntries(NAMES.map((n) => [n, [0, 0]])) as Record<Name, Tally>
/** Won and played by each player. */
export const RECORD = zero()
/** VERSUS[a][b] = [a's wins, b's wins] across the net. */
export const VERSUS = Object.fromEntries(NAMES.map((n) => [n, zero()])) as Record<
  Name,
  Record<Name, [number, number]>
>
const together: Record<string, Tally> = {}
/** STEPS[n] = everyone's record after n matches. */
export const STEPS: Record<Name, Tally>[] = [zero()]
for (const { teams, winner } of SEASON) {
  teams.forEach((us, side) => {
    const won = side === winner
    const pair = (together[pairKey(...us)] ??= [0, 0])
    pair[1]++
    if (won) pair[0]++
    for (const n of us) {
      RECORD[n][1]++
      if (won) RECORD[n][0]++
      for (const rival of teams[1 - side]) VERSUS[n][rival][won ? 0 : 1]++
    }
  })
  STEPS.push(structuredClone(RECORD))
}
/** Won and played on the same side. */
export const partners = (a: Name, b: Name): Tally => together[pairKey(a, b)] ?? [0, 0]
export const rate = ([won, played]: Tally) => (played ? (100 * won) / played : 0)
export const standings = (record: Record<Name, Tally> = RECORD) =>
  [...NAMES].sort((a, b) => rate(record[b]) - rate(record[a]) || record[b][0] - record[a][0])

/** Bench prediction league, best first. */
export const BENCH = tips(club.players, club.games, true).map((row) => ({
  name: nameOf(row.id),
  points: row.points,
}))
/** Matches in a row since each player last sat out. */
export const SINCE_REST = Object.fromEntries(
  NAMES.map((n) => {
    const id = idOf(n)
    const rested = club.games.findIndex((m) => m.rested.includes(id))
    return [n, club.games.slice(0, rested).filter((m) => m.slots.includes(id)).length]
  }),
) as Record<Name, number>
export const TABLE = leaderboard(club.players, club.games)
export const PAIRS = duos(club.players, club.games)
