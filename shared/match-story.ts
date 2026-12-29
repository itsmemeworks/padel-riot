import { confirmed, hasFour, type Game, type Player } from './model.js'
import { side } from './rotation.js'
import { record, outcome, percent, tips, predictPoints, type Stats } from './stats.js'

// Recompute from confirmed results. A correction or withdrawal automatically
// updates the story and never creates a second points entry or an alert.
export function seriesFor(m: Game, history: Game[], now: number) {
  if (!m.paired || !hasFour(m) || m.cancelled || m.score) return
  const [one, two, three, four] = m.slots
  const same = history.filter(
    (p) =>
      p.starts < m.starts &&
      confirmed(p, now) &&
      hasFour(p) &&
      m.slots.every((id) => p.slots.includes(id)) &&
      side(p, one) === side(p, two) &&
      side(p, three) === side(p, four),
  )
  if (!same.length) return
  const { wins, losses, draws } = record(same, one)
  return {
    a: wins,
    b: losses,
    draws,
    chaser: Math.abs(wins - losses) === 1 ? (wins < losses ? 'A' : 'B') : undefined,
  }
}
type Tip = ReturnType<typeof tips>[number]
export function place(rows: Tip[], id: string, cup = false) {
  const pick = rows.find((r) => r.id === id)
  if (!pick?.total) return
  // The league shares equal points. Only Cup predictions use exact sets
  // and fewer calls to separate two players on the same points.
  return (
    rows.filter(
      (r) =>
        r.total &&
        (r.points > pick.points ||
          (cup &&
            r.points === pick.points &&
            (r.exact > pick.exact || (r.exact === pick.exact && r.total < pick.total)))),
    ).length + 1
  )
}
export function recap(m: Game, history: Game[], members: Player[], now: number) {
  if (now < m.starts || !confirmed(m, now) || !Object.keys(m.predictions).length) return
  const prior = history.filter((p) => p.starts < m.starts && confirmed(p, now))
  const before = tips(members, prior),
    after = tips(members, [...prior, m])
  const picks = Object.entries(m.predictions)
    .map(([id, p]) => ({
      id,
      sets: p.sets,
      points: predictPoints(m, p),
      before: place(before, id),
      after: place(after, id),
    }))
    .sort((a, b) => b.points - a.points || (a.after ?? Infinity) - (b.after ?? Infinity))
  return picks.map((p) => ({ ...p, best: p.points > 0 && p.points === picks[0].points }))
}
export function comparison(row: Stats) {
  const games = row.played.slice(-10)
  return {
    size: games.length,
    recent: percent(games.filter((m) => outcome(m, row.id) === 'W').length, games.length),
    provisional: row.total > 0 && row.total < 5,
  }
}
