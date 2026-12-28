import { badgeProgress } from './badges.js'
import {
  type ID,
  type Game,
  type Group,
  type Prediction,
  type Cup,
  type Player,
  counts,
  confirmed,
  history,
  localTime,
  shift,
  active,
} from './model.js'
import { side, cupGames, cupLength } from './rotation.js'
export type Period = 'all' | 'year' | '90' | '30' | `20${number}`
export function selectPeriod(g: Group, period: Period = 'all', now = Date.now(), withReviews = false) {
  const games = withReviews
    ? g.games
        .filter((m) => m.score && !m.cancelled && m.starts <= now)
        .sort((a, b) => b.starts - a.starts)
    : history(g, now)
  return periodGames(games, period, now, localTime(now, g.settings.timeZone).day)
}

// Multiple ranges can share one confirmed, ordered history and one local day.
export function periodGames(games: Game[], period: Period, now: number, today: string) {
  if (/^20\d{2}$/.test(period))
    return games.filter((m) => m.day.startsWith(period + '-') && m.starts <= now)
  const since =
    period === 'all'
      ? ''
      : period === 'year'
        ? today.slice(0, 4) + '-01-01'
        : shift(today, 1 - Number(period))
  return games.filter(
    (m) =>
      m.day >= since &&
      m.starts <= now &&
      (period !== 'year' || m.day.slice(0, 4) === today.slice(0, 4)),
  )
}
export type Result = 'W' | 'L' | 'D'
function sideResult(winner: number, team: number): Result {
  return winner === -1 ? 'D' : winner === team ? 'W' : 'L'
}
export function outcome(m: Game, p: ID): Result {
  return sideResult(counts(m.score!).winner, side(m, p))
}
export const percent = (a: number, n: number) => (n ? Math.round((a * 100) / n) : 0)
export function record(
  matches: Game[],
  id: ID,
  other?: ID,
  mode: 'with' | 'against' | 'without' = 'with',
) {
  const played = matches
    .filter(
      (m) =>
        m.score &&
        !m.cancelled &&
        m.slots.includes(id) &&
        (!other ||
          (mode === 'without'
            ? !m.slots.includes(other) || side(m, id) !== side(m, other)
            : m.slots.includes(other) && (side(m, id) === side(m, other)) === (mode === 'with'))),
    )
    .sort((a, b) => a.starts - b.starts)
  let wins = 0,
    losses = 0,
    draws = 0,
    streak = 0,
    peak = 0,
    worst = 0,
    gamesFor = 0,
    gamesAgainst = 0,
    setsFor = 0,
    setsAgainst = 0,
    comebacks = 0,
    tiebreaks = 0,
    clean = 0,
    bagels = 0,
    bagelsAgainst = 0,
    openers = 0,
    conversions = 0,
    deciders = 0,
    minutes = 0
  const results = played.map((m) => {
    const a = side(m, id),
      b = 1 - a,
      score = m.score!,
      summary = counts(score),
      r = sideResult(summary.winner, a)
    minutes += m.minutes
    gamesFor += summary.games[a]
    gamesAgainst += summary.games[b]
    setsFor += summary.sets[a]
    setsAgainst += summary.sets[b]
    if (score.sets[0][a] > score.sets[0][b]) {
      openers++
      if (r === 'W') conversions++
    }
    if (r === 'W') {
      wins++
      streak = Math.max(0, streak) + 1
      peak = Math.max(peak, streak)
      if (score.sets[0][a] < score.sets[0][b]) comebacks++
      if (!summary.sets[b] && score.sets.length >= 2) clean++
      // Extra court time after 2–0 is often used for a spare set.
      if (
        score.sets.length === 3 &&
        summary.sets[0] + summary.sets[1] === 3 &&
        summary.sets[a] === 2 &&
        score.sets[2][a] > score.sets[2][b]
      )
        deciders++
    } else if (r === 'L') {
      losses++
      streak = Math.min(streak, 0) - 1
      worst = Math.max(worst, -streak)
    } else {
      draws++
      streak = 0
    }
    for (const [i, set] of score.sets.entries()) {
      if (set[a] === 6 && set[b] === 0) bagels++
      if (set[b] === 6 && set[a] === 0) bagelsAgainst++
      if (set[a] > set[b] && ((set[a] === 7 && set[b] === 6) || (score.tiebreak && i === 2))) tiebreaks++
    }
    return r
  })
  const total = played.length
  return {
    id,
    wins,
    losses,
    draws,
    total,
    rate: percent(wins, total),
    streak,
    peak,
    worst,
    gamesFor,
    gamesAgainst,
    setsFor,
    setsAgainst,
    comebacks,
    tiebreaks,
    clean,
    bagels,
    bagelsAgainst,
    openers,
    conversions,
    deciders,
    minutes,
    form: results.slice(-5),
    played,
    points: 3 * wins + draws,
    gameDiff: gamesFor - gamesAgainst,
    setDiff: setsFor - setsAgainst,
  }
}
export type Stats = ReturnType<typeof record>
type TableRow = Pick<Stats, 'id' | 'wins' | 'total' | 'rate' | 'setDiff' | 'gameDiff'>

export function rankOrder(a: TableRow, b: TableRow) {
  return (
    Number(!a.total) - Number(!b.total) ||
    b.wins * a.total - a.wins * b.total ||
    b.wins - a.wins ||
    b.setDiff - a.setDiff ||
    b.gameDiff - a.gameDiff
  )
}
export function leaderboard(members: Player[], games: Game[]) {
  return members.map((p) => record(games, p.id)).sort(rankOrder)
}

// The row is a layout position. A league place belongs only to an active
// player with five results, and exact ties share a place (1, 1, 3).
type Roster = readonly Pick<Player, 'id' | 'retired'>[]
function leagueOrder(members: Roster) {
  const playing = new Set(members.filter((p) => !p.retired).map((p) => p.id))
  return <T extends TableRow>(rows: readonly T[], assign: (row: T, place: number) => void) => {
    // Check eligibility once per player, outside the sort. Both groups keep
    // roster order on exact ties, even when two sides draw level again.
    const ranked: T[] = []
    const waiting: T[] = []
    for (const row of rows) {
      if (row.total >= 5 && playing.has(row.id)) ranked.push(row)
      else waiting.push(row)
    }
    ranked.sort(rankOrder)
    let place = 0
    for (let i = 0; i < ranked.length; i++) {
      if (!i || rankOrder(ranked[i - 1], ranked[i])) place = i + 1
      assign(ranked[i], place)
    }
    return waiting.length ? ranked.concat(waiting.sort(rankOrder)) : ranked
  }
}

export function leagueTable(members: Roster) {
  const order = leagueOrder(members)
  return <T extends TableRow>(rows: readonly T[]) => {
    const places = new Map<ID, number>()
    const ordered = order(rows, (row, place) => places.set(row.id, place))
    return { ordered, places }
  }
}

export function leaguePlaces(members: Roster, rows: readonly TableRow[]) {
  return leagueTable(members)(rows).places
}

export type RankRow = TableRow & {
  rank: number
  move: number
  best: number
  leads: number
  held: number
}

// Games arrive newest first. Each frame uses the same full-precision tie
// breaks and stable roster order as the table. Keep a player's place blank
// until they qualify, and measure runs in squad matches, including rests.
export function rankFrames(members: Player[], games: Game[]) {
  const frames: RankRow[][] = []
  replayRanks(members, games, frames)
  return frames
}

// A profile and the table need complete runs and lead counts, but only
// the replay needs a separate copy of every player after each match.
export function currentRanks(members: Player[], games: Game[]) {
  return replayRanks(members, games)
}

function replayRanks(members: Player[], games: Game[], frames?: RankRow[][]) {
  const order = leagueOrder(members)
  const advance = (p: RankRow, rank: number) => {
    p.move = p.rank ? p.rank - rank : 0
    p.held = p.rank === rank ? p.held + 1 : 1
    p.rank = rank
    p.best = p.best ? Math.min(p.best, rank) : rank
    if (rank === 1) p.leads++
  }
  const state = members.map(
    ({ id }): RankRow => ({
      id,
      total: 0,
      wins: 0,
      rate: 0,
      setDiff: 0,
      gameDiff: 0,
      rank: 0,
      move: 0,
      best: 0,
      leads: 0,
      held: 0,
    }),
  )
  const byId = new Map(state.map((p) => [p.id, p]))
  let rows: RankRow[] = []
  for (let i = games.length - 1; i >= 0; i--) {
    const m = games[i]
    if (m.score && !m.cancelled) {
      const { sets, games: points, winner } = counts(m.score)
      m.slots.forEach((id, k) => {
        const p = byId.get(id)
        if (!p) return
        const a = k < 2 ? 0 : 1,
          b = 1 - a
        p.total++
        if (winner === a) p.wins++
        p.rate = percent(p.wins, p.total)
        p.setDiff += sets[a] - sets[b]
        p.gameDiff += points[a] - points[b]
      })
    }
    rows = order(state, advance)
    if (frames) frames.push(rows.map((p) => ({ ...p })))
  }
  return rows
}
export function duos(members: Player[], games: Game[]) {
  return members
    .flatMap((a, i) =>
      members.slice(i + 1).map((b) => ({ ...record(games, a.id, b.id), partner: b.id })),
    )
    .filter((r) => r.total > 0)
    .sort((a, b) => b.wins - a.wins || b.rate - a.rate || b.gameDiff - a.gameDiff)
}
export function carry(games: Game[], a: ID, b: ID) {
  const pair = record(games, a, b),
    apartA = record(games, a, b, 'without'),
    apartB = record(games, b, a, 'without')
  return { pair, apartA, apartB, ...comparePair(pair, apartA, apartB) }
}

// Using only the totals lets mobile reuse the exact same verdict without
// recomputing a full playing history for every combination of partners.
type RecordSummary = Pick<Stats, 'id' | 'total' | 'rate'>
export function comparePair(pair: RecordSummary, apartA: RecordSummary, apartB: RecordSummary) {
  const liftA = pair.rate - apartA.rate,
    liftB = pair.rate - apartB.rate
  const enough = Math.min(pair.total, apartA.total, apartB.total) >= 3
  return {
    liftA,
    liftB,
    enough,
    carrier:
      !enough || Math.max(liftA, liftB) < 10 || Math.abs(liftA - liftB) < 10
        ? null
        : liftA > liftB
          ? apartB.id
          : apartA.id,
  }
}
export function predictPoints(m: Game, pick?: Prediction) {
  if (!pick || !m.score) return 0
  return pointsForCall(counts(m.score), pick)
}
export function pointsForCall({ winner, sets }: ReturnType<typeof counts>, pick?: Prediction) {
  if (!pick) return 0
  return (winner < 0 ? 2 : winner) !== pick.winner
    ? 0
    : 3 + 2 * Number(sets[0] === pick.sets[0] && sets[1] === pick.sets[1])
}
export function pickLog(games: Game[], id: ID, bench: boolean, now: number) {
  const entries = games
    .filter(
      (m) =>
        m.starts <= now && confirmed(m, now) && m.predictions[id] && (!bench || m.rested.includes(id)),
    )
    .sort((a, b) => a.starts - b.starts)
  let run = 0,
    best = 0
  const calls = entries
    .map((game) => {
      const pick = game.predictions[id]
      const result = counts(game.score!)
      const points = pointsForCall(result, pick)
      run = points > 0 ? run + 1 : 0
      best = Math.max(run, best)
      return { game, points, predicted: pick.sets, actual: result.sets }
    })
    .reverse()
  return { calls, run, best }
}

export function tips(members: Player[], games: Game[], reserve = false) {
  // A match can have a prediction from every player. Count its sets once.
  // Keep roster order for exact ties, even when the first caller was last.
  const rows = members.map(({ id }) => ({ id, total: 0, correct: 0, exact: 0, points: 0 }))
  const byPlayer = new Map(rows.map((row) => [row.id, row]))
  for (const m of games) {
    if (!m.score) continue
    let summary: ReturnType<typeof counts> | undefined
    for (const id of Object.keys(m.predictions)) {
      const row = byPlayer.get(id)
      const pick = m.predictions[id]
      if (!row || !pick || (reserve && !m.rested.includes(id))) continue
      const value = pointsForCall((summary ??= counts(m.score)), pick)
      row.total++
      row.points += value
      if (value > 0) row.correct++
      if (value === 5) row.exact++
    }
  }
  return rows.sort((a, b) => b.points - a.points || b.exact - a.exact || a.total - b.total)
}
export type CupLine = Pick<Stats, 'id' | 'points' | 'setDiff' | 'gameDiff'>

export const cupOrder = (a: CupLine, b: CupLine) =>
  b.points - a.points || b.setDiff - a.setDiff || b.gameDiff - a.gameDiff

// No appearance means no place. A player with a loss is still in the
// table, even when their set difference is below a waiting player's zero.
type CupEntry = CupLine & { total: number }
export const cupTableOrder = (a: CupEntry, b: CupEntry) =>
  Number(!a.total) - Number(!b.total) || cupOrder(a, b)

export function cupPlace(rows: CupLine[], index: number) {
  while (index > 0 && !cupOrder(rows[index - 1], rows[index])) index--
  return index + 1
}

export function cupRows(g: Pick<Group, 'games'>, c: Cup, at: number) {
  const matches = cupGames(g, c).filter((m) => confirmed(m, at))
  return c.roster.map((id) => record(matches, id)).sort(cupTableOrder)
}
export function podium<T extends CupLine>(rows: T[]) {
  return rows.filter((p) => !cupOrder(rows[0], p))
}
// One replay plan per snapshot. Never carry earned badges between viewers,
// score corrections, expired reviews or historical imports.
function replayTargets(g: Group, now: number, only?: ID) {
  const games = history(g, now)
    .filter((m) => m.starts <= now)
    .reverse()
  const roster = active(g).map((x) => x.id)
  // A single-player page only needs scores in which that player took part
  // or made a prediction. For the squad, tally each result once.
  const facts = only
    ? undefined
    : games.map((m) => ({
        summary: counts(m.score!),
        weekend: [0, 6].includes(new Date(m.day).getUTCDay()),
      }))
  const wins = new Map<ID, Set<ID>>()
  for (const c of g.cups) {
    if (c.endedEarly || (only && !c.roster.includes(only))) continue
    const rounds = cupGames(g, c)
      .filter((x) => confirmed(x, now))
      .sort((a, b) => a.starts - b.starts)
    if (rounds.length !== cupLength(c)) continue
    const game = rounds[rounds.length - 1].id
    for (const { id } of podium(cupRows({ games: rounds }, c, now))) {
      const titles = wins.get(id) ?? new Set<ID>()
      titles.add(game)
      wins.set(id, titles)
    }
  }
  return (p: ID) =>
    badgeProgress(
      p,
      roster,
      games,
      (m, summary) => {
        const pick = m.predictions[p]
        return !!pick && pointsForCall(summary ?? counts(m.score!), pick) === 5
      },
      wins.get(p) ?? new Set<ID>(),
      facts,
    )
}
export function seasonTargets(g: Group, now: number) {
  return replayTargets(g, now)
}
export function targets(g: Group, p: ID, now = Date.now()) {
  return replayTargets(g, now, p)(p)
}
export function recap(g: Group, period: string, person: string | undefined, now: number) {
  const pool = history(g, now).filter((m) => m.starts <= now && m.day.startsWith(period + '-'))
  const games = person ? pool.filter((m) => m.slots.includes(person)) : pool
  const list = person ? g.players.filter((p) => p.id === person) : g.players
  const rows = leaderboard(list, games).filter((r) => r.total)
  const scorers = rows.slice().sort((a, b) => b.wins - a.wins || b.rate - a.rate)
  const longest = rows.filter((r) => r.peak >= 2).sort((a, b) => b.peak - a.peak)[0]
  const streaks = longest ? rows.filter((r) => r.peak === longest.peak).map((r) => r.id) : []
  const teams = duos(g.players, games).filter(
    (d) => d.wins > 0 && (!person || d.id === person || d.partner === person),
  )
  const pair = teams[0]
  const pairs = pair ? teams.filter((d) => d.wins === pair.wins) : []
  const minutes = games.reduce((v, m) => v + m.minutes, 0)
  const sets = games.reduce((v, m) => v + (m.score?.sets.length || 0), 0)
  const forecasts = tips(list, pool)
  const best = forecasts[0]
  return {
    games,
    minutes,
    sets,
    scorers,
    longest,
    streaks,
    pair,
    pairs,
    best,
    forecasts,
    played: rows.length,
  }
}
