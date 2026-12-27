import {
  confirmed,
  counts,
  hasFour,
  scoreLine,
  winnerFirst,
  setDone,
  type Cup,
  type Game,
  type Group,
  type ID,
  type Score,
} from './model.js'
import { cupGames, cupLength, cupQuota, side, splits } from './rotation.js'
import { cupOrder, cupRows, podium, tips, type CupLine, type Stats } from './stats.js'

type RaceRow = CupLine & { left: number }
export const cupHonours = [
  'champion',
  'second',
  'pair',
  'calls',
  'margin',
  'rise',
  'bottle',
  'spoon',
] as const
export type Honour = {
  kind: (typeof cupHonours)[number]
  title: string
  players: ID[]
  metric: string
  value: number
  extra?: number
}

export type CupStory = NonNullable<ReturnType<typeof cupStory>>
export type CupProjection = NonNullable<CupStory['preview']>

const places = (rows: Stats[]) => rows.map((r) => r.id)
const best = <T>(rows: T[], key: (r: T) => number) => {
  const top = Math.max(...rows.map(key))
  return rows.filter((r) => key(r) === top)
}

function awards(g: Group, c: Cup, table: Stats[], done: Game[]) {
  const winners = podium(table)
  const list: Honour[] = [
    {
      kind: 'champion',
      title: winners.length === 1 ? 'Cup champion' : 'Joint champions',
      players: places(winners),
      metric: '{0} pts · Wins {1}',
      value: winners[0].points,
      extra: winners[0].wins,
    },
  ]
  // Points, set and game difference may tie even when individuals have different win counts.
  if (winners.some((p) => p.wins !== winners[0].wins)) {
    list[0].metric = '{0} pts'
    delete list[0].extra
  }
  if (winners.length === 1 && table.length > 1) {
    const next = podium(table.slice(1))
    list.push({
      kind: 'second',
      title: next.length > 1 ? 'Runners-up' : 'Runner-up',
      players: places(next),
      metric: '{0} pts',
      value: next[0].points,
    })
  }
  const pairs = new Map<string, { players: ID[]; points: number; diff: number }>()
  const dropped = new Map<ID, number>()
  for (const game of done) {
    const { winner, games } = counts(game.score!)
    const first = game.score!.sets[0]
    for (const team of [0, 1]) {
      const players = game.slots.slice(2 * team, 2 * team + 2).sort()
      const key = JSON.stringify(players)
      const pair = pairs.get(key) ?? { players, points: 0, diff: 0 }
      pair.points += winner === team ? 3 : winner === -1 ? 1 : 0
      pair.diff += games[team] - games[1 - team]
      pairs.set(key, pair)
      if (winner === 1 - team && setDone(first) && first[team] > first[1 - team])
        for (const player of players) dropped.set(player, (dropped.get(player) ?? 0) + 1)
    }
  }
  const duos = best(
    best([...pairs.values()], (p) => p.points),
    (p) => p.diff,
  )
  if (duos.length < pairs.size)
    for (const duo of duos)
      list.push({
        kind: 'pair',
        title: duos.length === 1 ? 'Partnership of the season' : 'Joint best pair',
        players: duo.players,
        metric: '{0} pts · Game difference {1}',
        value: duo.points,
        extra: duo.diff,
      })
  const picks = tips(
    g.players.filter((p) => c.roster.includes(p.id)),
    done,
  ).filter((p) => p.total)
  if (picks.length >= 2 && picks[0].points > 0) {
    const top = picks.filter(
      (r) => r.points === picks[0].points && r.exact === picks[0].exact && r.total === picks[0].total,
    )
    list.push({
      kind: 'calls',
      title: top.length === 1 ? 'Top predictor' : 'Joint top predictors',
      players: top.map((r) => r.id),
      metric: '{0} prediction points · {1} exact',
      value: top[0].points,
      extra: top[0].exact,
    })
  }
  const biggest = best(table, (p) => p.gameDiff)
  if (biggest[0].gameDiff > 0)
    list.push({
      kind: 'margin',
      title: 'Most dominant',
      players: places(biggest),
      metric: 'Game difference +{0}',
      value: biggest[0].gameDiff,
    })
  // Each player's own chronological half-way mark, including their draws.
  const gains = table.map((r) => {
    const half = r.total / 2
    const first = r.played.slice(0, half).reduce((n, m) => {
      const { winner } = counts(m.score!)
      return n + (winner < 0 ? 1 : winner === side(m, r.id) ? 3 : 0)
    }, 0)
    return { id: r.id, value: r.points - 2 * first }
  })
  const improved = best(gains, (p) => p.value)
  if (improved[0].value > 0)
    list.push({
      kind: 'rise',
      title: 'Most improved',
      players: improved.map((p) => p.id),
      metric: '+{0} pts in the second half',
      value: improved[0].value,
    })
  if (dropped.size) {
    const losses = best([...dropped.entries()], ([, n]) => n)
    list.push({
      kind: 'bottle',
      title: 'Spoke too soon',
      players: losses.map(([p]) => p),
      metric: 'Lost after winning set one · {0}',
      value: losses[0][1],
    })
  }
  const spoon = table.filter((p) => !cupOrder(p, table.at(-1)!))
  if (spoon.length < table.length)
    list.push({
      kind: 'spoon',
      title: 'Wooden spoon',
      players: places(spoon),
      metric: '{0} pts',
      value: spoon[0].points,
    })
  return list
}

export const sampleScores: Score[] = [
  {
    sets: [
      [6, 4],
      [6, 4],
    ],
    timed: false,
    tiebreak: false,
  },
  {
    sets: [
      [6, 4],
      [4, 6],
    ],
    timed: true,
    tiebreak: false,
  },
  {
    sets: [
      [4, 6],
      [4, 6],
    ],
    timed: false,
    tiebreak: false,
  },
]

export function projection(rows: RaceRow[], teams: ID[], score: Score) {
  const { winner, sets, games } = counts(score)
  return rows
    .map((row) => {
      const position = teams.indexOf(row.id)
      if (position === -1) return row
      const team = position < 2 ? 0 : 1
      return {
        id: row.id,
        points: row.points + (winner === team ? 3 : winner < 0 ? 1 : 0),
        setDiff: row.setDiff + sets[team] - sets[1 - team],
        gameDiff: row.gameDiff + games[team] - games[1 - team],
        left: row.left - 1,
      }
    })
    .sort(cupOrder)
}

// Only rule someone out if they cannot even tie for first on points.
// Winning every remaining appearance maximises their gap to each rival.
// A locked partner necessarily earns the same points, even in a draw.
// Unassigned fixtures remain open. On very large schedules the search
// budget can leave extra names in contention but can never eliminate one.
export function outOnPoints(rows: RaceRow[], locked: ID[][]) {
  const index = new Map(rows.map((p, i) => [p.id, i]))
  const games = locked.map((team) => team.map((p) => index.get(p)!))
  const lead = Math.max(...rows.map((p) => p.points))
  let budget = 6000
  return rows
    .filter((row) => {
      const max = row.points + row.left * 3
      if (max < lead) return true
      if (!games.length) return false
      const me = index.get(row.id)!
      const pts = rows.map((p) => p.points)
      const rests: number[][] = []
      for (const team of games) {
        const seat = team.indexOf(me)
        if (seat < 0) rests.push(team)
        else pts[team[seat ^ 1]] += 3
      }
      if (pts.some((n) => n > max)) return true
      if (rests.length > 24) return false
      function possible(i: number): boolean {
        if (i === rests.length || --budget < 0) return true
        const four = rests[i]
        for (const a of [1, 0, 3]) {
          const b = a === 1 ? 1 : 3 - a
          if (four.some((p, seat) => pts[p] + (seat < 2 ? a : b) > max)) continue
          four.forEach((p, seat) => (pts[p] += seat < 2 ? a : b))
          if (possible(i + 1)) return true
          four.forEach((p, seat) => (pts[p] -= seat < 2 ? a : b))
        }
        return false
      }
      return !possible(0)
    })
    .map((r) => r.id)
}

export function cupStory(g: Group, c: Cup, now: number, rows = cupRows(g, c, now), focus?: Game) {
  if (c.endedEarly || !rows.length) return
  const fixtures = cupGames(g, c)
  const done = fixtures.filter((m) => confirmed(m, now))
  const remaining = cupLength(c) - done.length
  if (!remaining) return { awards: awards(g, c, rows, done) }
  const pending = fixtures.filter((m) => !confirmed(m, now)).sort((a, b) => a.starts - b.starts)
  const locked = pending.filter((m) => m.paired && hasFour(m))
  const standings = rows.map(({ id, total, points, setDiff, gameDiff }) => ({
    id,
    points,
    setDiff,
    gameDiff,
    left: cupQuota(c) - total,
  }))
  const out = outOnPoints(
    standings,
    locked.map((m) => m.slots),
  )
  const race = { out, limits: standings.map((r) => ({ id: r.id, max: r.points + r.left * 3 })) }
  const next = focus ?? locked.find((m) => !m.score) ?? pending.find((m) => !m.score && hasFour(m))
  // Never fill a vacancy, leak a sealed team pick or project a submitted result.
  if ((next && (!pending.includes(next) || next.score || !hasFour(next))) || (!next && pending.length))
    return { race }
  const sample = !next?.paired
  const available =
    next?.slots ??
    [...standings]
      .sort((a, b) => b.left - a.left)
      .slice(0, 4)
      .map((p) => p.id)
  if (
    available.length !== 4 ||
    available.some((id) => !standings.some((p) => p.id === id && p.left > 0))
  )
    return { race }
  const teams = sample ? splits(g, available, next)[0].four : next.slots
  const others = locked.filter((m) => m !== next).map((m) => m.slots)
  // The official table uses roster order for equal records. Keep it in previews as well.
  const base = new Map(standings.map((p) => [p.id, p]))
  const roster = c.roster.map((id) => base.get(id)!)
  const scenarios = sampleScores.map((score) => {
    const after = projection(roster, teams, score)
    const top = podium(after)
    const knocked = (
      remaining === 1
        ? after.filter((p) => cupOrder(p, after[0])).map((p) => p.id)
        : outOnPoints(after, others)
    ).filter((id) => !out.includes(id))
    const tie = after[top.length]
    return {
      score: scoreLine(winnerFirst(score)),
      leaders: top.map((r) => r.id),
      points: top[0].points,
      knocked,
      tiebreak:
        tie?.points !== top[0].points ? undefined : tie.setDiff !== top[0].setDiff ? 'sets' : 'games',
    }
  })
  return { race, preview: { sample, fixture: next?.id, final: remaining === 1, teams, scenarios } }
}

// Old seasons only need their place in the selector and title roll. Keep
// full tables, awards and fixtures scoped to the single selected season.
export function seasons(g: Group, now: number) {
  const games = new Map<string, Game[]>()
  for (const m of g.games) {
    if (!m.cup || !confirmed(m, now)) continue
    const list = games.get(m.cup) ?? []
    list.push(m)
    games.set(m.cup, list)
  }
  const titles = new Map<string, number>()
  const items = g.cups.map((c) => {
    const played = games.get(c.id) ?? []
    const winners =
      !c.endedEarly && played.length === cupLength(c)
        ? podium(cupRows({ games: played }, c, now)).map((row) => row.id)
        : []
    for (const id of winners) titles.set(id, 1 + (titles.get(id) ?? 0))
    return { id: c.id, title: c.title, at: c.at, winners, endedEarly: !!c.endedEarly }
  })
  return {
    items,
    champions: [...titles].map(([id, titles]) => ({ id, titles })).sort((a, b) => b.titles - a.titles),
  }
}
