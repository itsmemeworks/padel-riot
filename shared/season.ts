import { counts, setDone, type Game, type ID, type Player } from './model.js'
import { side } from './rotation.js'
import { leaderboard, record, duos, comparePair, percent, type Stats } from './stats.js'

/** Denominators behind a player’s scorelines. A tie-break counts once per set,
 * while its match appears only once in the evidence. A spare third set after
 * a straight start and a tied finish are not decided third sets. */
export function scoreSplits(row: Stats) {
  const opening: Game[] = [],
    ahead: Game[] = [],
    behind: Game[] = [],
    deciding: Game[] = [],
    breakers: Game[] = [],
    setsPlayed: Game[] = []
  let breaks = 0
  const games = row.played.slice().reverse()
  for (const game of games) {
    const { sets, tiebreak } = game.score!
    const a = side(game, row.id)
    const margin = ([left, right]: [number, number]) => left - right
    const lead = margin(sets[0]) * (a === 0 ? 1 : -1)
    if (lead !== 0) {
      opening.push(game)
      if (lead > 0) ahead.push(game)
      else behind.push(game)
    }
    if (sets.some((set) => margin(set) !== 0)) setsPlayed.push(game)
    if (sets.length === 3 && margin(sets[0]) * margin(sets[1]) < 0 && margin(sets[2]) !== 0)
      deciding.push(game)
    const tieCount = sets.filter(
      ([x, y], i) => (tiebreak && i === 2) || (Math.max(x, y) === 7 && Math.min(x, y) === 6),
    ).length
    if (tieCount) {
      breaks += tieCount
      breakers.push(game)
    }
  }
  function entry(label: string, won: number, scorecards: Game[], total = scorecards.length) {
    return { label, won, total, scorecards, rate: total ? percent(won, total) : null }
  }
  return [
    entry('Sets won', row.setsFor, setsPlayed, row.setsFor + row.setsAgainst),
    entry('Games won', row.gamesFor, games, row.gamesFor + row.gamesAgainst),
    entry('Opening sets won', row.openers, opening),
    entry('Wins after taking set one', row.conversions, ahead),
    entry('Wins after losing set one', row.comebacks, behind),
    entry('Tie-breaks won', row.tiebreaks, breakers, breaks),
    entry('Deciding sets won', row.deciders, deciding),
  ]
}

export type Unit = 'matches' | 'sets' | 'games'
export function ledger(s: Stats, unit: Unit) {
  const [won, lost] =
    unit === 'matches'
      ? [s.wins, s.losses]
      : unit === 'sets'
        ? [s.setsFor, s.setsAgainst]
        : [s.gamesFor, s.gamesAgainst]
  const total = unit === 'matches' ? s.total : won + lost
  return { id: s.id, won, lost, total, diff: won - lost, rate: percent(won, total) }
}
export function months(games: Game[], members: Player[]) {
  const groups = new Map<string, Game[]>()
  for (const m of games) {
    const month = m.day.slice(0, 7)
    if (!groups.has(month)) groups.set(month, [])
    groups.get(month)!.push(m)
  }
  return Array.from(groups, ([month, games]) => ({
    month,
    games,
    rows: leaderboard(members, games),
  })).sort((a, b) => b.month.localeCompare(a.month))
}
// Only enumerate matchups that actually happened. All four player IDs
// matter, but neither court side nor the order within a pair matters.
export function series(games: Game[]) {
  const groups = new Map<string, { left: ID[]; right: ID[]; games: Game[] }>()
  for (const m of games) {
    if (!m.score || m.cancelled || m.slots.length !== 4) continue
    const [left, right] = [m.slots.slice(0, 2).sort(), m.slots.slice(2).sort()].sort(([a], [b]) =>
      a < b ? -1 : 1,
    )
    const key = left.concat(right).join('|')
    if (!groups.has(key)) groups.set(key, { left, right, games: [] })
    groups.get(key)!.games.push(m)
  }
  return Array.from(groups, ([key, { left, right, games }]) => ({
    key,
    left,
    right,
    line: record(games, left[0]),
  })).sort(
    (a, b) => b.line.total - a.line.total || b.line.played.at(-1)!.starts - a.line.played.at(-1)!.starts,
  )
}
export function cumulative(played: Game[], id: ID, unit: Unit) {
  let left = 0,
    right = 0
  return [
    { left, right },
    ...played.map((m) => {
      const a = side(m, id),
        c = counts(m.score!)
      left += unit === 'matches' ? Number(c.winner === a) : c[unit][a]
      right += unit === 'matches' ? Number(c.winner === 1 - a) : c[unit][1 - a]
      return { left, right }
    }),
  ]
}
// Compute all pair lifts without rescanning the archive for each comparison.
export function partnerships(members: Player[], games: Game[]) {
  const people = new Map(leaderboard(members, games).map((r) => [r.id, r]))
  return duos(members, games).map((pair) => {
    const apart = (id: ID) => {
      const p = people.get(id)!,
        total = p.total - pair.total
      return { id, total, rate: percent(p.wins - pair.wins, total) }
    }
    const a = apart(pair.id),
      b = apart(pair.partner)
    return { pair, a, b, ...comparePair(pair, a, b) }
  })
}
export function matchRecords(games: Game[]) {
  const matches = games.flatMap((m) => {
    if (!m.score || m.cancelled) return []
    const score = m.score,
      c = counts(score),
      w = c.winner
    const margin = w === -1 ? 0 : c.games[w] - c.games[1 - w]
    const returning = w >= 0 && score.sets[0][w] < score.sets[0][1 - w]
    const split =
      score.sets.length > 1 &&
      (score.sets[0][0] - score.sets[0][1]) * (score.sets[1][0] - score.sets[1][1]) < 0
    const ties = score.sets.filter(
      ([a, b], i) => (score.tiebreak && i === 2) || (Math.max(a, b) === 7 && Math.min(a, b) === 6),
    ).length
    return [{ game: m, games: c.games[0] + c.games[1], margin, ties, returning, split }]
  })
  const pick = (metric: 'games' | 'margin' | 'ties') => {
    const value = matches.reduce((best, m) => Math.max(m[metric], best), 0)
    return { value, leaders: matches.filter((m) => value && m[metric] === value).map((m) => m.game) }
  }
  return {
    longest: pick('games'),
    biggest: pick('margin'),
    most: pick('ties'),
    comebacks: matches.filter((m) => m.returning).length,
    splits: matches.filter((m) => m.split).length,
    ties: matches.filter((m) => m.ties).length,
  }
}
export function frequencies(games: Game[]) {
  const hist = new Map<string, number>()
  for (const m of games)
    for (const [i, set] of (m.score?.sets ?? []).entries()) {
      if (m.cancelled || !setDone(set) || (m.score!.tiebreak && i === 2)) continue
      const label = Math.max(...set) + '–' + Math.min(...set)
      hist.set(label, (hist.get(label) || 0) + 1)
    }
  return [...hist.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

// Match the original profile rule. Prefer established pairings. Show the
// sample size even when every available pairing is new.
export function connections(games: Game[], roster: Player[], id: ID, paired: boolean) {
  const rows = roster
    .filter((p) => p.id !== id)
    .map((p) => ({ ...record(games, id, p.id, paired ? 'with' : 'against'), other: p.id }))
    .filter((line) => line.total > 0)
    .sort((a, b) => (paired ? 1 : -1) * (b.wins / b.total - a.wins / a.total) || b.total - a.total)
  return { rows, highlight: rows.find((r) => r.total >= 3) ?? rows[0] }
}

// A missing invitation, unknown reply or imported non-participant does not
// count as an absence. Two courts booked for the same session share replies.
export function attendance(games: Game[], who: ID) {
  const away = new Set<ID>()
  const turns = new Set<ID>()
  let last = ''
  for (const m of games) {
    if (m.cancelled || !m.score || m.slots.includes(who)) continue
    const id = m.session && !m.session.lead ? m.session.other : m.id
    if (m.rested.includes(who)) {
      turns.add(id)
      if (!last || last < m.day) last = m.day
    } else if (m.answers[who] === false) away.add(id)
  }
  for (const key of turns) away.delete(key)
  return { turns: turns.size, away: away.size, last }
}
