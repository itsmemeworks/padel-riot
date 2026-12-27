import { confirmed, type Cup, type ID, type Game, type Group } from './model.js'
import { cupQuota, cupLength, cupGames } from './rotation.js'
import { cupPlace, cupRows, cupTableOrder, outcome, type Result, type Stats } from './stats.js'
import { type CupProjection, type CupStory, cupStory, sampleScores, projection } from './cup-race.js'

// A pending score hasn't given anyone points yet. Keep this decision aid
// tied to the same match and clock as the actual Cup table.
export function cupVoid(m: Game, now: number, ended: boolean) {
  return { ended, loss: confirmed(m, now) ? m.slots.filter((id) => outcome(m, id) !== 'L') : [] }
}

export type SeasonLine = Pick<
  Stats,
  'id' | 'wins' | 'losses' | 'draws' | 'total' | 'points' | 'setDiff' | 'gameDiff'
> & {
  place: number | null
  marks: Result[]
  max: number
}
export type SeasonDesk = {
  rows: SeasonLine[]
  out: ID[]
  roster: ID[]
  played: number
  total: number
  quota: number
}
export function seasonPace(games: Game[], now: number, matches: number) {
  const start = now - 56 * 86400000
  const n = games.filter((m) => m.starts >= start && m.starts <= now && confirmed(m, now)).length
  return n ? Math.max(1, Math.ceil((matches * 8) / n)) : undefined
}
export function seasonLines(table: Stats[], quota: number): SeasonLine[] {
  return table.map(({ id, wins, losses, draws, total, points, setDiff, gameDiff, played }, i) => ({
    id,
    wins,
    losses,
    draws,
    total,
    points,
    setDiff,
    gameDiff,
    place: total ? cupPlace(table, i) : null,
    marks: played.map((m) => outcome(m, id)),
    max: points + 3 * (quota - total),
  }))
}
export function cupDays(
  g: Group,
  c: Cup,
  now: number,
  table = cupRows(g, c, now),
  story: CupStory | undefined = cupStory(g, c, now, table),
): SeasonDesk {
  const quota = cupQuota(c)
  const rows = seasonLines(table, quota)
  return {
    rows,
    out: story?.race?.out ?? [],
    roster: c.roster,
    played: cupGames(g, c).filter((m) => confirmed(m, now)).length,
    total: cupLength(c),
    quota,
  }
}

// Only uses the teams and hypothetical outcomes already disclosed for this Cup.
// No league result, prediction or score review is created by changing the slider.
export function replayTable(base: SeasonDesk, preview: CupProjection, index: number): SeasonDesk {
  const scene = preview.scenarios[index],
    score = sampleScores[index]
  if (!scene || !score) return base
  const byID = new Map(base.rows.map((r) => [r.id, r]))
  const before = base.roster.map((id) => {
    const r = byID.get(id)!
    return { id, points: r.points, left: base.quota - r.total, setDiff: r.setDiff, gameDiff: r.gameDiff }
  })
  const after = projection(before, preview.teams, score)
  const rows = after.map((result) => {
    const old = byID.get(result.id)!
    const r = { ...old, ...result }
    if (preview.teams.includes(r.id)) {
      const mark: Result = r.points - old.points === 3 ? 'W' : r.points === old.points ? 'L' : 'D'
      r.marks = [...r.marks, mark]
      r.total++
      if (mark === 'W') r.wins++
      else if (mark === 'D') r.draws++
      else r.losses++
    }
    r.max = r.points + result.left * 3
    return r
  })
  rows.sort(cupTableOrder)
  for (const [i, r] of rows.entries()) r.place = r.total ? cupPlace(rows, i) : null
  return { ...base, played: base.played + 1, rows, out: [...new Set([...base.out, ...scene.knocked])] }
}
