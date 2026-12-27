import {
  counts,
  CHAMPION_WINDOW,
  latestTitle,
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
import { cupRows, leagueTable, outcome, predictPoints, record, targets, type Stats } from './stats.js'

export function homeChampion(g: Group, at: number) {
  const c = latestTitle(g, at)
  const f = c?.finale
  if (!c || !f || f.superseded || at >= f.at + CHAMPION_WINDOW) return
  return { cup: c.id, title: c.title, game: f.game, winners: f.winners, at: f.at }
}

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
  // Keep legacy from/to lanes distinct. Tied players must never overlap.
  const table = leagueTable(players)
  const frame = (games: Game[]) => table(players.map((p) => record(games, p.id)))
  const { ordered: before, places: first } = frame(prior)
  const { ordered: after, places: last } = frame([...prior, m])
  const movers = after.flatMap(({ id }) => {
    const from = first.get(id)
    const to = last.get(id)
    return from && to && from > to ? [{ id, from, to }] : []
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
  // Keep the two frames based on the same matches, even when a phone only
  // downloaded the most recent page of history. No score means no row.
  const rate = (row: Stats) => (row.total ? Math.round((1000 * row.wins) / row.total) / 10 : null)
  const rows = after.flatMap((row, i) => {
    if (!row.total) return []
    const j = before.findIndex((x) => x.id === row.id)
    return [
      {
        id: row.id,
        from: before[j].total ? j + 1 : 0,
        to: i + 1,
        placeBefore: first.get(row.id) ?? 0,
        placeAfter: last.get(row.id) ?? 0,
        before: rate(before[j]),
        after: rate(row)!,
      },
    ]
  })
  const old = before.find((x) => x.id === me)
  const mine = after.find((x) => x.id === me)
  const cup = g.cups.find((x) => x.id === m.cup && x.roster.includes(me))
  const tally = counts(m.score!)
  const index = m.slots.indexOf(me) < 2 ? 0 : 1
  const other = index ? m.slots.slice(0, 2) : m.slots.slice(2)
  const lead =
    tally.winner === 1 - index && m.slots.includes(me)
      ? other.flatMap((id) => {
          const { wins, losses } = record([...prior, m], me, id, 'against')
          return wins > losses ? [{ id, wins, losses }] : []
        })[0]
      : undefined
  const slide = {
    lead,
    rows,
    previous: old?.streak ?? 0,
    streak: mine?.streak ?? 0,
    best: mine?.peak ?? 0,
    personalBest: !!mine && mine.streak > 1 && mine.streak > (old?.peak ?? 0),
    games: [tally.games[index], tally.games[1 - index]],
    wonSets: tally.sets[index],
    fromCup: !!cup,
    cupPoints: cup
      ? cupRows({ games: [...prior, m] }, cup, at).find((x) => x.id === me)?.points
      : undefined,
    exact: Object.keys(m.predictions).filter((id) => predictPoints(m, m.predictions[id]) === 5),
  }
  const championCup =
    cup?.finale?.game === m.id && cup.finale.at <= at && !cup.endedEarly ? cup.id : undefined
  return { result: outcome(m, me), movers, breaks, badges, sides, sets: setsText, slide, championCup }
}
