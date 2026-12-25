// The sums behind the big screen. Everything here is worked out from the same
// 96 matches as the rest of the page, and none of it knows about React.
import { NAMES, SEASON, STEPS, VERSUS, partners, rate, standings, type Name } from '../league'

/** Two players, either across the net from each other or on the same side. */
export type StatsPair = { a: Name; b: Name; together: boolean }
export type WonLost = [won: number, lost: number]
export type Meeting = {
  /** Which match of the season it was, counting from 1. */
  match: number
  day: string
  /** Against each other: did `a` win? Together: did they win? */
  won: boolean
}
type Match = Pick<(typeof SEASON)[number], 'teams' | 'winner' | 'day'>

/** Best win rate first, like the table in the app. */
export const ORDER = standings()

export function recordOf({ a, b, together }: StatsPair): WonLost {
  if (!together) return [...VERSUS[a][b]]
  const [won, played] = partners(a, b)
  return [won, played - won]
}

/** Five steps from losing (0) to winning (4). The middle is too close to call. */
export type Heat = 0 | 1 | 2 | 3 | 4
export function heat([won, lost]: WonLost): Heat {
  const played = won + lost
  const edge = played ? (won - lost) / played : 0
  if (edge < -0.4) return 0
  if (edge < -0.1) return 1
  if (edge <= 0.1) return 2
  return edge <= 0.4 ? 3 : 4
}

/** Every match the pair shared in this way, oldest first. */
export function meetings({ a, b, together }: StatsPair, season: readonly Match[] = SEASON): Meeting[] {
  return season.flatMap(({ teams, winner, day }, i) => {
    const sideOf = (n: Name) => teams.findIndex((team) => team.includes(n))
    const [us, them] = [sideOf(a), sideOf(b)]
    if (us < 0 || them < 0 || (us === them) !== together) return []
    return [{ match: i + 1, day, won: winner === us }]
  })
}

/** Wins minus losses before the first meeting and after each one. */
export function lead(met: readonly Meeting[]): number[] {
  const steps = [0]
  for (const { won } of met) steps.push(steps[steps.length - 1] + (won ? 1 : -1))
  return steps
}

export function currentRun(met: readonly Meeting[]): { won: boolean; length: number } | null {
  if (!met.length) return null
  const { won } = met[met.length - 1]
  const broken = met.findLastIndex((m) => m.won !== won)
  return { won, length: met.length - 1 - broken }
}

/** Who this player has the worst time against, or the best time with. */
export function natural(name: Name, together: boolean): Name {
  const score = (other: Name) => {
    const [won, lost] = recordOf({ a: name, b: other, together })
    // Pairs without a match between them are nobody's favourite.
    if (!(won + lost)) return -1
    return together ? won / (won + lost) : lost / (won + lost)
  }
  return ORDER.filter((n) => n !== name).reduce((best, n) => (score(n) > score(best) ? n : best))
}

/** Early win rates jump about, so the season chart starts once they settle. */
export const FROM = 14
export const LAST = STEPS.length - 1
export const rateAfter = (name: Name, match: number) => rate(STEPS[match][name])
export const orderAfter = (match: number) => standings(STEPS[match])
/** Whole tens around every win rate there is to show. The race is run to the top one. */
export const RANGE = (() => {
  const all = NAMES.flatMap((n) =>
    STEPS.slice(FROM).flatMap((step) => (step[n][1] ? [rate(step[n])] : [])),
  )
  return [Math.floor(Math.min(...all) / 10) * 10, Math.ceil(Math.max(...all) / 10) * 10] as const
})()

/** Who was top, as runs of matches: the season in one strip. */
export function leaders() {
  const runs: { name: Name; from: number; length: number }[] = []
  for (let match = FROM; match <= LAST; match++) {
    const [name] = orderAfter(match)
    const run = runs.at(-1)
    if (run?.name === name) run.length++
    else runs.push({ name, from: match, length: 1 })
  }
  return runs
}

/** The first match of each month on the chart, starting with the left edge. */
export function months(from = FROM, season: readonly Pick<Match, 'day'>[] = SEASON) {
  const ticks: { match: number; day: string }[] = []
  for (let match = from; match <= season.length; match++) {
    const { day } = season[match - 1]
    if (ticks.at(-1)?.day.slice(0, 7) !== day.slice(0, 7)) ticks.push({ match, day })
  }
  return ticks
}

/** Two labels as near to their lines as they can be without touching. */
export function apart(
  first: number,
  second: number,
  gap: number,
  top: number,
  bottom: number,
): [number, number] {
  const firstOnTop = first <= second
  let [high, low] = firstOnTop ? [first, second] : [second, first]
  const push = Math.max(0, gap - (low - high)) / 2
  high -= push
  low += push
  const shift = Math.max(0, top - high) - Math.max(0, low - bottom)
  high += shift
  low += shift
  return firstOnTop ? [high, low] : [low, high]
}

/**
 * Arrow keys on the grid. −1 is the row or column of names, and nobody has
 * a cell against themselves, so the diagonal is stepped over.
 */
export type Spot = [row: number, column: number]
export function step([row, column]: Spot, key: string, size = NAMES.length): Spot | null {
  if (key === 'Home') return [row, row === 0 ? 1 : 0]
  if (key === 'End') return [row, row === size - 1 ? size - 2 : size - 1]
  const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[key]
  if (!move) return null
  let next: Spot = [row + move[0], column + move[1]]
  if (next[0] === next[1]) next = [next[0] + move[0], next[1] + move[1]]
  return next.some((n) => n < -1 || n >= size) ? null : next
}
