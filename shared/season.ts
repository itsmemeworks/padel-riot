import { counts, setDone, type Game, type ID, type Player } from './model.js'
import { side } from './rotation.js'
import {
  leaderboard,
  record,
  duos,
  comparePair,
  percent,
  tips,
  type Result,
  type Stats,
} from './stats.js'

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
// Compute a lift from the same totals on the hub and the full pair report.
function liftFrom(people: ReadonlyMap<ID, Stats>) {
  return <T extends Pick<Stats, 'id' | 'total' | 'wins' | 'rate'> & { partner: ID }>(pair: T) => {
    const apart = (id: ID) => {
      const p = people.get(id)!
      const total = p.total - pair.total
      return { id, total, rate: percent(p.wins - pair.wins, total) }
    }
    const a = apart(pair.id),
      b = apart(pair.partner)
    return { pair, a, b, ...comparePair(pair, a, b) }
  }
}
export function partnerships(members: Player[], games: Game[]) {
  const people = new Map(leaderboard(members, games).map((r) => [r.id, r]))
  return duos(members, games).map(liftFrom(people))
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

// A partnership settles after three matches. Rivals need five meetings.
// Keep the short samples available so the profile can mark them as early.
export function connections(games: Game[], roster: Player[], id: ID, paired: boolean) {
  const rows = roster
    .filter((p) => p.id !== id)
    .map((p) => ({ ...record(games, id, p.id, paired ? 'with' : 'against'), other: p.id }))
    .filter((line) => line.total > 0)
    .sort((a, b) => (paired ? 1 : -1) * (b.wins / b.total - a.wins / a.total) || b.total - a.total)
  const minimum = paired ? 3 : 5
  // A short rivalry is still early. Prefer three meetings to a one-off
  // result until somebody qualifies for a claim.
  const highlight = rows.find((r) => r.total >= minimum) ?? rows.find((r) => r.total >= 3) ?? rows[0]
  return { rows, minimum, highlight }
}

function sessionKey(m: Game) {
  return m.session && !m.session.lead ? m.session.other : m.id
}

function absence(m: Game, who: ID) {
  if (m.slots.includes(who)) return
  if (m.rested.includes(who)) return 'rest'
  if (m.answers[who] === false) return 'away'
}

// A missing invitation, unknown reply or imported non-participant does not
// count as an absence. Two courts booked for the same session share replies.
export function attendance(games: Game[], who: ID) {
  const away = new Set<ID>()
  const turns = new Set<ID>()
  let last = ''
  for (const m of games) {
    if (m.cancelled || !m.score) continue
    const kind = absence(m, who)
    if (kind === 'rest') {
      turns.add(sessionKey(m))
      if (!last || last < m.day) last = m.day
    } else if (kind === 'away') away.add(sessionKey(m))
  }
  for (const key of turns) away.delete(key)
  return { turns: turns.size, away: away.size, last }
}

// Group the session keys once for a whole table. Only repeated keys need
// per-player sets to reconcile a rest and a reply from two different courts.
export function rosterAttendance(games: Game[], players: ID[]) {
  if (players.length < 4 || games.length < 50) return players.map((id) => attendance(games, id))
  const single = new Map<ID, Game | null>()
  const shared: Game[] = []
  for (const m of games) {
    if (m.cancelled || !m.score) continue
    const key = sessionKey(m)
    const first = single.get(key)
    if (first === undefined) single.set(key, m)
    else {
      if (first) {
        shared.push(first)
        single.set(key, null)
      }
      shared.push(m)
    }
  }
  // For each single court visit just the recorded players, rests and
  // replies. Playing takes precedence over a rest, and either over a no.
  const totals = new Map(
    players.map((id) => [id, { row: attendance(shared, id), seen: undefined as Game | undefined }]),
  )
  for (const m of single.values()) {
    if (!m) continue
    for (const id of m.slots) {
      const member = totals.get(id)
      if (member) member.seen = m
    }
    for (const id of m.rested) {
      const member = totals.get(id)
      if (!member || member.seen === m) continue
      member.seen = m
      member.row.turns++
      if (member.row.last < m.day) member.row.last = m.day
    }
    for (const id in m.answers) {
      if (m.answers[id] !== false) continue
      const member = totals.get(id)
      if (member && member.seen !== m) member.row.away++
    }
  }
  return players.map((id) => ({ ...totals.get(id)!.row }))
}

function blankMeeting() {
  return {
    wins: 0,
    losses: 0,
    draws: 0,
    total: 0,
    setsFor: 0,
    setsAgainst: 0,
    gamesFor: 0,
    gamesAgainst: 0,
    form: [] as Result[],
  }
}
type Meeting = ReturnType<typeof blankMeeting>

// Index the two partnerships and four rivalries that actually played each
// match. A request for the home screen only needs the two partnerships.
// The lower roster index owns the line. Flipping the selector flips its form.
export function pairTable(members: Player[], games: Game[], withRivals = true) {
  const index = new Map(members.map((p, i) => [p.id, i]))
  const partners = new Map<number, Meeting>()
  const opponents = new Map<number, Meeting>()
  const size = members.length
  const key = (a: number, b: number) => Math.min(a, b) * size + Math.max(a, b)
  for (const m of games.slice().sort((a, b) => a.starts - b.starts)) {
    if (!m.score || m.cancelled || m.slots.length !== 4) continue
    const result = counts(m.score)
    const ids = m.slots.map((p) => index.get(p))
    const mark = (x: number, y: number, bucket: Map<number, Meeting>) => {
      const a = ids[x],
        b = ids[y]
      if (a === undefined || b === undefined || a === b) return
      const k = key(a, b)
      let line = bucket.get(k)
      if (!line) bucket.set(k, (line = blankMeeting()))
      const side = (a < b ? x : y) < 2 ? 0 : 1
      const outcome = result.winner === -1 ? 'D' : result.winner === side ? 'W' : 'L'
      line.total++
      if (outcome === 'W') line.wins++
      else if (outcome === 'L') line.losses++
      else line.draws++
      line.gamesFor += result.games[side]
      line.gamesAgainst += result.games[1 - side]
      line.setsFor += result.sets[side]
      line.setsAgainst += result.sets[1 - side]
      if (bucket === opponents) {
        if (line.form.length === 5) line.form.shift()
        line.form.push(outcome)
      }
    }
    mark(0, 1, partners)
    mark(2, 3, partners)
    if (withRivals) {
      mark(0, 2, opponents)
      mark(0, 3, opponents)
      mark(1, 2, opponents)
      mark(1, 3, opponents)
    }
  }
  const ids = (k: number) => [members[Math.floor(k / size)].id, members[k % size].id]
  const pairs = [...partners]
    .sort(([a], [b]) => a - b)
    .map(([k, r]) => {
      const [id, partner] = ids(k)
      return {
        id,
        partner,
        wins: r.wins,
        losses: r.losses,
        total: r.total,
        rate: percent(r.wins, r.total),
        gameDiff: r.gamesFor - r.gamesAgainst,
      }
    })
    .sort((a, b) => b.wins - a.wins || b.rate - a.rate || b.gameDiff - a.gameDiff)
  const against = (id: ID, other: ID): Meeting => {
    const a = index.get(id),
      b = index.get(other)
    if (a === undefined || b === undefined) return blankMeeting()
    const r = opponents.get(key(a, b))
    if (!r) return blankMeeting()
    return a < b
      ? r
      : {
          total: r.total,
          wins: r.losses,
          losses: r.wins,
          draws: r.draws,
          setsFor: r.setsAgainst,
          setsAgainst: r.setsFor,
          gamesFor: r.gamesAgainst,
          gamesAgainst: r.gamesFor,
          form: r.form.map((v) => (v === 'W' ? 'L' : v === 'L' ? 'W' : 'D')),
        }
  }
  const rivalries = () =>
    [...opponents]
      .sort(([a], [b]) => a - b)
      .map(([k, r]) => {
        const [a, b] = ids(k)
        const [id, other] = r.wins >= r.losses ? [a, b] : [b, a]
        const wins = Math.max(r.wins, r.losses)
        return {
          id,
          other,
          wins,
          losses: Math.min(r.wins, r.losses),
          total: r.total,
          rate: percent(wins, r.total),
        }
      })
  return { pairs, against, rivalries }
}

type Sample = Pick<Stats, 'wins' | 'total'>
export const meetingOrder = (a: Sample, b: Sample) =>
  b.wins * a.total - a.wins * b.total || b.total - a.total

// Use one period for the five hub answers. Predictions only count after
// agreement, even when the player is exploring provisional match results.
export function leagueAnswers(members: Player[], games: Game[], rows: Stats[], checked: Game[]) {
  const roster = members.filter((p) => !p.retired)
  const people = new Map(rows.map((r) => [r.id, r]))
  const { pairs, rivalries } = pairTable(roster, games)
  const lifts = pairs
    .map(liftFrom(people))
    .filter((p) => p.carrier)
    .sort((a, b) => Math.max(b.liftA, b.liftB) - Math.max(a.liftA, a.liftB))
  const playing = new Set(roster.map((p) => p.id))
  return {
    rivals: rivalries()
      .filter((r) => r.total >= 5)
      .sort(meetingOrder),
    pairs: pairs.filter((r) => r.total >= 5).sort(meetingOrder),
    lifts,
    tips: tips(roster, checked).filter((r) => r.total),
    runs: rows.filter((r) => playing.has(r.id) && r.peak > 0).sort((a, b) => b.peak - a.peak),
  }
}
