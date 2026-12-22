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
export function selectPeriod(g: Group, period: Period = 'all', now = Date.now()) {
  const today = localTime(now, g.settings.timeZone).day
  if (/^20\d{2}$/.test(period))
    return history(g, now).filter((m) => m.day.startsWith(period + '-') && m.starts <= now)
  const since =
    period === 'all'
      ? ''
      : period === 'year'
        ? today.slice(0, 4) + '-01-01'
        : shift(today, 1 - Number(period))
  return history(g, now).filter(
    (m) =>
      m.day >= since &&
      m.starts <= now &&
      (period !== 'year' || m.day.slice(0, 4) === today.slice(0, 4)),
  )
}
export type Result = 'W' | 'L' | 'D'
export function outcome(m: Game, p: ID): Result {
  const { winner } = counts(m.score!)
  return winner === -1 ? 'D' : winner === side(m, p) ? 'W' : 'L'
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
    deciders = 0,
    minutes = 0
  const results = played.map((m) => {
    const a = side(m, id),
      b = 1 - a,
      score = m.score!,
      summary = counts(score),
      r = outcome(m, id)
    minutes += m.minutes
    gamesFor += summary.games[a]
    gamesAgainst += summary.games[b]
    setsFor += summary.sets[a]
    setsAgainst += summary.sets[b]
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
export function leaderboard(members: Player[], games: Game[]) {
  return members
    .map((p) => record(games, p.id))
    .sort(
      (a, b) =>
        b.wins / (b.total || 1) - a.wins / (a.total || 1) ||
        b.wins - a.wins ||
        b.setDiff - a.setDiff ||
        b.gameDiff - a.gameDiff,
    )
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
  const { winner, sets } = counts(m.score)
  return (winner < 0 ? 2 : winner) !== pick.winner
    ? 0
    : 3 + 2 * Number(sets[0] === pick.sets[0] && sets[1] === pick.sets[1])
}
export function tips(members: Player[], games: Game[], reserve = false) {
  return members
    .map((p) => {
      const picks = games.filter(
        (m) => m.score && m.predictions[p.id] && (!reserve || m.rested.includes(p.id)),
      )
      const values = picks.map((m) => predictPoints(m, m.predictions[p.id]))
      return {
        id: p.id,
        total: picks.length,
        correct: values.filter((n) => n > 0).length,
        exact: values.filter((n) => n === 5).length,
        points: values.reduce((a, b) => a + b, 0),
      }
    })
    .sort((a, b) => b.points - a.points || b.exact - a.exact || a.total - b.total)
}
export function cupRows(g: Pick<Group, 'games'>, c: Cup, at: number) {
  const matches = cupGames(g, c).filter((m) => confirmed(m, at))
  return c.roster
    .map((id) => record(matches, id))
    .sort((a, b) => b.points - a.points || b.setDiff - a.setDiff || b.gameDiff - a.gameDiff)
}
export function podium(rows: Stats[]) {
  return rows.filter(
    (p) =>
      p.points === rows[0].points && p.setDiff === rows[0].setDiff && p.gameDiff === rows[0].gameDiff,
  )
}
export function targets(g: Group, p: ID, now = Date.now()) {
  const games = history(g, now),
    m = record(games, p),
    played = m.played
  const spreads = (partner: boolean) =>
    active(g)
      .filter((q) => q.id !== p)
      .map((q) => record(played, p, q.id, partner ? 'with' : 'against'))
  const partners = spreads(true),
    rivals = spreads(false),
    pick = tips([{ id: p, name: '' }], games)[0]
  const wonCups = g.cups.filter(
    (c) =>
      c.roster.includes(p) &&
      !c.endedEarly &&
      cupGames(g, c).filter((x) => confirmed(x, now)).length === cupLength(c) &&
      podium(cupRows(g, c, now)).some((r) => r.id === p),
  ).length
  const goals: [string, string, number, number, string][] = [
    ['First serve', 'Play your first match', m.total, 1, 'ball'],
    ['Off the mark', 'Win a match', m.wins, 1, 'trophy'],
    ['Never say die', 'Win from a set down', m.comebacks, 1, 'bolt'],
    ['Hot hands', 'Win three in a row', m.peak, 3, 'flame'],
    ['The regular', 'Play ten matches', m.total, 10, 'ball'],
    ['Crystal ball', 'Nail the exact set score', pick.exact, 1, 'star'],
    [
      'Full house',
      'Win with three different partners',
      partners.filter((x) => x.wins).length,
      3,
      'group',
    ],
    ['No crumbs', 'Win a set 6–0', m.bagels, 1, 'star'],
    [
      'Weekend warrior',
      'Play five weekend matches',
      played.filter((x) => [0, 6].includes(new Date(x.day).getUTCDay())).length,
      5,
      'bolt',
    ],
    ['Nerves of steel', 'Win five tie-breaks', m.tiebreaks, 5, 'bolt'],
    [
      'Night shift',
      'Play ten matches from 8pm',
      played.filter((x) => x.time >= '20:00').length,
      10,
      'star',
    ],
    [
      'Power pair',
      'Win ten times with one partner',
      Math.max(0, ...partners.map((x) => x.wins)),
      10,
      'group',
    ],
    ['Quick work', 'Win ten in straight sets', m.clean, 10, 'bolt'],
    ['Hat trick', 'Predict three exact scores', pick.exact, 3, 'star'],
    ['Cup royalty', 'Win a Cup', wonCups, 1, 'trophy'],
    ['Unstoppable', 'Win six in a row', m.peak, 6, 'flame'],
    ['Rent free', 'Beat one rival 15 times', Math.max(0, ...rivals.map((x) => x.wins)), 15, 'trophy'],
    ['Pressure player', 'Win ten deciding sets', m.deciders, 10, 'bolt'],
    ['Century club', 'Win 100 sets', m.setsFor, 100, 'trophy'],
    ['Frequent flyer', 'Play 50 matches', m.total, 50, 'ball'],
    ['Court resident', 'Spend 100 hours on court', Math.floor(m.minutes / 60), 100, 'ball'],
    ['Legend', 'Win 100 matches', m.wins, 100, 'trophy'],
  ]
  return goals.map(([title, desc, count, target, icon]) => ({
    title,
    desc,
    count,
    target,
    icon,
    earned: count >= target,
    fraction: Math.min(count / target, 1),
  }))
}
export function recap(g: Group, period: string, person: string | undefined, now: number) {
  const games = history(g, now).filter(
    (m) => m.day.startsWith(period) && (!person || m.slots.includes(person)),
  )
  const list = person ? g.players.filter((p) => p.id === person) : g.players
  const rows = leaderboard(list, games).filter((r) => r.total)
  const scorers = rows.slice().sort((a, b) => b.wins - a.wins || b.rate - a.rate)
  const longest = rows.filter((r) => r.peak >= 2).sort((a, b) => b.peak - a.peak)[0]
  const pair = duos(g.players, games).find(
    (d) => d.wins > 0 && (!person || d.id === person || d.partner === person),
  )
  const minutes = games.reduce((v, m) => v + m.minutes, 0)
  const sets = games.reduce((v, m) => v + (m.score?.sets.length || 0), 0)
  const best = tips(list, games)[0]
  return { games, minutes, sets, scorers, longest, pair, best, played: rows.length }
}
