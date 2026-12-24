import {
  counts,
  scoreLine,
  active,
  confirmed,
  resultTime,
  player,
  hasFour,
  type Game,
  type Group,
  type ID,
} from './model.js'
import { leaderboard, outcome, targets } from './stats.js'

export function catchUp(g: Group, me: ID, at: number) {
  // An imported result or a fresh install with past results has no pending reveal.
  const pending = new Set(g.pendingResults)
  let latest: Game | undefined
  let total = 0
  const through = player(g, me)?.caughtUpTo ?? -1
  for (const m of g.games) {
    if (
      !m.review ||
      (!pending.has(m.id) && !m.review.reveal?.includes(me)) ||
      !hasFour(m) ||
      !m.slots.includes(me) ||
      !confirmed(m, at) ||
      resultTime(m) <= through
    )
      continue
    total++
    if (
      !latest ||
      resultTime(m) > resultTime(latest) ||
      (resultTime(m) === resultTime(latest) && m.starts > latest.starts)
    )
      latest = m
  }
  return { latest, more: Math.max(0, total - 1) }
}
export function nextFinish(g: Group, me: ID, at: number) {
  return catchUp(g, me, at).latest
}
export function finishStats(g: Group, m: Game, me: ID, at: number) {
  const players = active(g)
  const prior = g.games.filter((f) => f.starts < m.starts && confirmed(f, at))
  const before = leaderboard(players, prior)
  const after = leaderboard(players, [...prior, m])
  const movers = after.flatMap((row, i) => {
    const from = before.findIndex((r) => r.id === row.id)
    return row.total && from > i && before[from].total ? [{ id: row.id, from: from + 1, to: i + 1 }] : []
  })
  const breaks = before.flatMap(({ id, streak }) => {
    if (!m.slots.includes(id) || Math.abs(streak) < 3) return []
    const result = outcome(m, id)
    return (streak > 0 ? result !== 'W' : result !== 'L') ? [{ id, run: streak }] : []
  })
  const badges = targets(g, me, at)
    .filter((b) => b.game === m.id)
    .map(({ title, key, art, game }) => ({ title, key, art, game }))
  const reverse = counts(m.score!).winner === 1
  const sides = [m.slots.slice(0, 2), m.slots.slice(2)]
  if (reverse) sides.reverse()
  const sets = m.score!.sets.map(([a, b]) =>
    reverse ? ([b, a] as [number, number]) : ([a, b] as [number, number]),
  )
  const setsText = scoreLine({ ...m.score!, sets }).split('  ')
  return { result: outcome(m, me), movers, breaks, badges, sides, sets: setsText }
}
