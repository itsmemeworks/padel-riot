import { active, confirmed, due, hasFour, type Game, type Group, type ID } from './model.js'
import { leaderboard, outcome, targets } from './stats.js'

export function nextFinish(g: Group, me: ID, at: number) {
  // An imported result or a fresh install with past results has no pending reveal.
  let latest: Game | undefined
  for (const m of g.games) {
    if (!m.review?.reveal?.includes(me) || !hasFour(m) || !m.slots.includes(me) || !confirmed(m, at))
      continue
    if (!latest || (latest.review!.acceptedAt ?? due(latest)) < (m.review.acceptedAt ?? due(m)))
      latest = m
  }
  return latest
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
  const badges = targets(g, me, at).filter((b) => b.game === m.id)
  return { result: outcome(m, me), movers, breaks, badges }
}
