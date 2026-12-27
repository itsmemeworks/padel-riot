import { confirmed, counts, hasFour, name, fullName, type Game, type Group } from './model.js'

export type ScoreView = 'confirmed' | 'all' | 'review' | 'correction' | 'imported'
export type ScoreOrder = 'newest' | 'oldest' | 'closest' | 'most'

export function scoredGames(g: Group) {
  return g.games.filter((m) => m.score && !m.cancelled && hasFour(m)).sort((a, b) => b.starts - a.starts)
}

// Searches are entirely local. Never put typed names, scorelines or club names
// into URLs, telemetry or persisted preferences.
export function foldQuery(s: string) {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[’‘]/gu, "'")
    .replace(/[‐‑‒–—−]/gu, '-')
    .replace(/(\d)\s*-\s*(?=\d)/gu, '$1-')
}
export function resultText(g: Group, m: Game, localDate: string, court: string) {
  const [year, month, day] = m.day.split('-')
  const values = [
    ...m.slots.flatMap((id) => [name(g, id), fullName(g, id)]),
    m.venue,
    m.court,
    court,
    m.day,
    localDate,
    day + '/' + month + '/' + year,
    Number(day) + '/' + Number(month) + '/' + year,
    m.time,
  ]
  // People tend to say “the 7–6” whichever team entered the score.
  for (const [a, b] of m.score?.sets ?? [])
    values.push(a + '-' + b, b + '-' + a, a + ':' + b, b + ':' + a)
  return ' ' + foldQuery(values.join(' ')) + ' '
}
export function findScores(
  games: Game[],
  now: number,
  options: { year: string; who: string; order: ScoreOrder; view: ScoreView; query: string },
  index: Map<string, string>,
) {
  const { year, who, order, view, query } = options
  const terms = foldQuery(query)
    .split(/[\s,&+]+/)
    .filter(Boolean)
    // A 1–9 search must not match an 11–9 tie-break or part of a date.
    .map((t) => (/^\d{1,2}[-:]\d{1,2}$/.test(t) ? ' ' + t + ' ' : t))
  const ranked = games.filter((m) => {
    if (!m.score || m.cancelled || !hasFour(m)) return false
    if (year !== 'all' && !m.day.startsWith(year + '-')) return false
    if (who !== 'all' && !m.slots.includes(who)) return false
    const final = confirmed(m, now)
    if (view === 'confirmed' && !final) return false
    if (view === 'review' && final) return false
    if (view === 'correction' && (final || !m.review?.change)) return false
    if (view === 'imported' && !m.imported) return false
    const text = index.get(m.id) ?? ''
    return terms.every((t) => text.includes(t))
  })
  if (order === 'newest' || order === 'oldest') {
    return ranked.sort((a, b) => (order === 'oldest' ? a.starts - b.starts : b.starts - a.starts))
  }
  // As on the leaderboard a match tie-break counts as a set, never as ten games.
  return ranked
    .map((m) => {
      const [a, b] = counts(m.score!).games
      return { m, weight: order === 'closest' ? Math.abs(a - b) : -(a + b) }
    })
    .sort((a, b) => a.weight - b.weight || b.m.starts - a.m.starts)
    .map(({ m }) => m)
}

// Only requested on the native Results screen. A compact index covers all
// pages. Match details, replies, messages and booking links stay out of it.
export function resultIndex(g: Group, now: number) {
  const games = scoredGames(g)
  const seen = new Set(games.flatMap((m) => m.slots))
  const roster = g.players
    .filter((p) => !p.retired || seen.has(p.id))
    .map((p) => ({ id: p.id, name: name(g, p.id) }))
  const rosterIndex = new Map(roster.map((p, i) => [p.id, i]))
  const courts: { venue: string; court: string }[] = []
  const lookup = new Map<string, number>()
  const rows = games.map((m) => {
    const label = m.secondCourt ? m.court + ' + ' + m.secondCourt : m.court
    const key = JSON.stringify([m.venue, label])
    let court = lookup.get(key)
    if (court === undefined) {
      court = courts.length
      lookup.set(key, court)
      courts.push({ venue: m.venue, court: label })
    }
    const open = !confirmed(m, now)
    return {
      id: m.id,
      day: m.day,
      time: m.time,
      minutes: m.minutes,
      court,
      four: m.slots.map((id) => rosterIndex.get(id) ?? -1),
      sets: m.score!.sets,
      breaker: m.score!.tiebreak || undefined,
      pending: open || undefined,
      correction: open && m.review?.change ? true : undefined,
      imported: m.imported || undefined,
    }
  })
  return { roster, courts, rows }
}
