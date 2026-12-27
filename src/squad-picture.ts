import { active, type Group, type Game, type Player } from '../shared/model'
import { rotation } from '../shared/rotation'
import { record, leaderboard, leaguePlaces, outcome, type Stats } from '../shared/stats'

// Keep the date order stable for a long club. An unused slot stays in
// roster order, and neither a future draw nor a disputed score moves a face.
export function squadPhoto(group: Group, games: Game[], now: number) {
  const members = active(group)
  const table = leaderboard(members, games)
  const places = leaguePlaces(members, table)
  const leaders = new Set(table.filter((r) => places.get(r.id) === 1).map((r) => r.id))
  const rows = new Map(table.map((s) => [s.id, s]))
  const latest = (p: Player) => rows.get(p.id)?.played.at(-1)?.starts ?? -Infinity
  const line = members.length <= 10 ? members : members.slice().sort((a, b) => latest(b) - latest(a))
  const next = group.games
    .filter((m) => !m.cancelled && !m.slots.length && m.starts > now)
    .sort((x, y) => x.starts - y.starts)[0]
  const rest = games.length && members.length > 4 ? rotation(group, next?.starts)[0] : undefined
  return { line, rows, rest, next, leaders }
}

export type Picture = ReturnType<typeof squadPhoto>
export function teammates(pic: Picture, p: Player, me: string) {
  const r = pic.rows.get(p.id)!
  const choices = pic.line.filter((q) => q.id !== p.id)
  function order(mode: 'with' | 'against', min: number) {
    return choices
      .map((q) => ({ p: q, r: record(r.played, p.id, q.id, mode) }))
      .filter((t) => t.r.total >= min)
      .sort((a, b) => b.r.wins / b.r.total - a.r.wins / a.r.total || b.r.total - a.r.total)
  }
  const best = order('with', 3)[0]
  const others = order('against', 5)
  const self = me === p.id
  return {
    best,
    good: others.find(({ r }) => r.wins > r.losses),
    hard: others.findLast(({ r }) => r.losses > r.wins),
    withMe: !self && record(r.played, p.id, me),
    againstMe: !self && record(r.played, me, p.id, 'against'),
  }
}
export function cardForm(r: Stats) {
  let wins = 0
  return r.played.map((m, i) => {
    if (outcome(m, r.id) === 'W') wins++
    return wins / (i + 1)
  })
}
