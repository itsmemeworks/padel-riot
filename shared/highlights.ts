import { counts, history, type Game, type Group, type ID } from './model.js'
import { cupGames, cupLength } from './rotation.js'
import { cupRows, podium, record, targets, tips, percent } from './stats.js'
import type { Badge } from './badges.js'

export type Chapter = {
  title: string
  figure: string
  note: string
  values: number[]
  people: ID[]
  color: number
  awards?: string[]
}
type Final = { day: string; winners: ID[]; points: number }
type Pair = { a: ID; b: ID; wins: number; losses: number; draws: number; meetings: number }

function titles(g: Group, now: number, available: Set<ID>): Final[] {
  const winners: Final[] = []
  for (const cup of g.cups) {
    if (cup.endedEarly) continue
    const scores = cupGames(g, cup).filter((m) => available.has(m.id))
    if (scores.length !== cupLength(cup)) continue
    const last = scores.reduce((a, b) => (a.starts >= b.starts ? a : b))
    const top = podium(cupRows(g, cup, now))
    if (top.length) winners.push({ day: last.day, winners: top.map((p) => p.id), points: top[0].points })
  }
  return winners.sort((a, b) => b.day.localeCompare(a.day))
}
function leaders<T>(rows: T[], value: (x: T) => number) {
  const max = rows.reduce((n, row) => Math.max(n, value(row)), 0)
  return max > 0 ? rows.filter((r) => value(r) === max) : []
}

// Bucket appearances in encounter order before asking record to score them.
// Calls still use the entire period, including predictions made from the bench.
function standings(people: Group['players'], pool: Game[]) {
  const appearances = new Map<ID, Game[]>()
  if (people.length > 4) {
    for (const p of people) appearances.set(p.id, [])
    for (const m of pool) {
      for (const [i, id] of m.slots.entries()) {
        if (m.slots.indexOf(id) === i) appearances.get(id)?.push(m)
      }
    }
  }
  const rows = people
    .map((p) => record(appearances.get(p.id) ?? pool, p.id))
    .filter((p) => p.total)
    .sort((a, b) => b.wins - a.wins || b.rate - a.rate)
  const forecasts = tips(people, pool).filter((p) => p.total)
  return { rows, forecasts }
}

// Aggregate confirmed matches once per season, with the same treatment of
// winners, joint records, predictions and deciding tie-breaks in every app.
function chapters(
  table: ReturnType<typeof standings>,
  period: string,
  pool: Game[],
  finals: Final[],
  goals: Badge[],
  person?: ID,
): Chapter[] {
  const games = person ? pool.filter((m) => m.slots.includes(person)) : pool
  if (!games.length) return []
  const rows = person ? table.rows.filter((p) => p.id === person) : table.rows
  const all = rows.map((r) => r.id)
  const pages: Chapter[] = []
  function add(
    title: string,
    figure: string | number,
    note: string,
    values: number[],
    ids: ID[],
    color: number,
    awards?: string[],
  ) {
    pages.push({ title, figure: String(figure), note, values, people: ids, color, awards })
  }
  const team = new Map<string, Pair>(),
    rivals = new Map<string, Pair>()
  let minutes = 0,
    sets = 0,
    played = 0
  const matches = games.map((m) => {
    minutes += m.minutes
    const score = m.score!
    sets += score.sets.length
    const tally = counts(score)
    const total = tally.games[0] + tally.games[1]
    played += total
    // Use a fixed ID order for a consistent orientation even if teams
    // swap ends. Personal recaps always show the viewer's result first.
    for (let i = 0; i < 3; i++)
      for (let j = i + 1; j < 4; j++) {
        const x = m.slots[i],
          y = m.slots[j]
        if (person && x !== person && y !== person) continue
        const table = Math.floor(i / 2) === Math.floor(j / 2) ? team : rivals
        const swap = person ? y === person : x > y
        const a = swap ? y : x,
          b = swap ? x : y
        const k = a + '|' + b
        let p = table.get(k)
        if (!p) {
          p = { a, b, wins: 0, losses: 0, draws: 0, meetings: 0 }
          table.set(k, p)
        }
        p.meetings++
        if (tally.winner < 0) p.draws++
        else if (tally.winner === Math.floor((swap ? j : i) / 2)) p.wins++
        else p.losses++
      }
    return { m, total }
  })
  add(
    person ? 'Your matches' : 'Squad matches',
    games.length,
    sets === 1 || played === 1 ? 'Sets {0} · Games {1}' : '{0} sets · {1} games',
    [sets, played],
    all,
    0x1741dc,
  )
  const top = leaders(rows, (r) => r.wins)
  if (person && rows.length) {
    const row = rows[0]
    add(
      'Win rate',
      row.rate + '%',
      'Wins {0} · Losses {1} · Draws {2}',
      [row.wins, row.losses, row.draws],
      all,
      0x5426bd,
    )
  } else if (top.length) {
    const first = top[0]
    add(
      'Most wins',
      first.wins,
      top.length > 1 ? 'Joint leaders · {0} players' : '{0}% win rate',
      [top.length > 1 ? top.length : first.rate],
      top.map((p) => p.id),
      0x5426bd,
    )
  }
  const runs = leaders(rows, (r) => r.peak)
  if (runs.length && runs[0].peak > 1) {
    const n = runs[0].peak
    add(
      'Longest hot streak',
      n,
      '{0} in a row',
      [n],
      runs.map((r) => r.id),
      0xaf3323,
    )
  }
  const pairs = leaders([...team.values()], (r) => r.wins)
  if (pairs.length) {
    const first = pairs[0]
    const players = [...new Set(pairs.flatMap((p) => [p.a, p.b]))]
    add(
      'Power pair',
      first.wins,
      pairs.length > 1 ? '{0} pairs tied on wins' : '{0}% together',
      [pairs.length > 1 ? pairs.length : percent(first.wins, first.meetings)],
      players,
      0x5a28b8,
    )
  }
  const heroes = leaders(rows, (r) => r.comebacks)
  if (heroes.length) {
    const rebounds = rows.reduce((n, r) => n + r.comebacks, 0) / (person ? 1 : 2)
    add(
      'Comeback wins',
      rebounds,
      person ? 'From a set down' : 'Most by one player · {0}',
      person ? [] : [heroes[0].comebacks],
      // Credit a single comeback to the winning pair. For a collection,
      // show everyone rather than assigning the squad total to the leader.
      rebounds === 1 ? heroes.map((r) => r.id) : all,
      0x006352,
    )
  }
  const meetings = [...rivals.values()]
    .filter((p) => p.meetings >= 2)
    .sort((a, b) => b.meetings - a.meetings || Math.abs(a.wins - a.losses) - Math.abs(b.wins - b.losses))
  const duel = meetings[0]
  if (duel) {
    const tied = meetings.filter((p) => p.meetings === duel.meetings).length
    add(
      'Frequent opponents',
      duel.wins + '–' + duel.losses,
      'Meetings {0} · Draws {1}',
      [duel.meetings, duel.draws, tied],
      [duel.a, duel.b],
      0x1542d9,
    )
  }
  const marathons = leaders(matches, (p) => p.total)
  if (marathons.length) {
    const { m, total } = marathons[0]
    add(
      'Most games in a match',
      total,
      marathons.length > 1 ? '{0} matches tied' : m.score!.sets.map(([x, y]) => x + '–' + y).join('  '),
      marathons.length > 1 ? [marathons.length] : [],
      m.slots,
      0xa33323,
    )
  }
  // A personal prediction can come from a night on the bench. It must not
  // add a match to the play count, alter court time or become a win.
  const forecasts = person ? table.forecasts.filter((p) => p.id === person) : table.forecasts
  // A personal record includes missed calls. A squad prize needs a
  // positive score and belongs to everyone on that score.
  const holders = person ? forecasts : leaders(forecasts, (r) => r.points)
  if (holders.length) {
    const first = holders[0]
    add(
      'Prediction points',
      first.points,
      holders.length > 1 ? 'Level at the top.' : 'Correct {0} · Exact {1}',
      // Older clients read these two slots even with a shared note.
      [first.correct, first.exact],
      holders.map((t) => t.id),
      0x1649d8,
    )
  }
  add(
    'Time on court',
    Math.floor(minutes / 60) + 'h' + (minutes % 60 ? ' ' + (minutes % 60) + 'm' : ''),
    'Average per match · {0} min',
    [Math.round(minutes / games.length)],
    all,
    0x005d4c,
  )
  if (person) {
    const earned = goals
      .filter((b) => b.day?.startsWith(period + '-'))
      .sort((a, b) => a.day!.localeCompare(b.day!))
    if (earned.length)
      add(
        'New badges',
        earned.length,
        'Badges',
        [],
        [person],
        0x53249d,
        earned.slice(0, 3).map((b) => b.title),
      )
  }
  const cups = finals.filter(
    (f) => f.day.startsWith(period + '-') && (!person || f.winners.includes(person)),
  )
  if (cups.length) {
    const latest = cups[0]
    add(
      person ? 'Cup titles' : 'Cups completed',
      cups.length,
      'Latest winning score · {0} pts',
      [latest.points],
      // A single Cup can name its winners. Across multiple competitions
      // the winners of the latest one didn't necessarily win the others.
      person ? [person] : cups.length === 1 ? latest.winners : all,
      0x6032aa,
    )
  }
  return pages
}

export function highlights(g: Group, key: string, me: ID | undefined, now: number): Chapter[] {
  const pool = history(g, now).filter((m) => m.starts <= now)
  const matches = pool.filter((m) => m.day.startsWith(key + '-'))
  const people = me ? g.players.filter((p) => p.id === me) : g.players
  return chapters(
    standings(people, matches),
    key,
    matches,
    titles(g, now, new Set(pool.map((m) => m.id))),
    me ? targets(g, me, now) : [],
    me,
  )
}

// Shared vocabulary and integer roster references keep even a decade of
// monthly and annual summaries small. No club/personal names or private
// recordings are copied into the table. Phones translate on display.
export function storyIndex(g: Group, now: number, me: ID, goals: Badge[], index: Map<ID, number>) {
  const pool = history(g, now).filter((m) => m.starts <= now)
  const finals = titles(g, now, new Set(pool.map((m) => m.id)))
  const intervals = new Map<string, Game[]>()
  for (const m of pool)
    for (const key of [m.day.slice(0, 4), m.day.slice(0, 7)]) {
      if (!intervals.has(key)) intervals.set(key, [])
      intervals.get(key)!.push(m)
    }
  const vocabulary: string[] = []
  const keys = new Map<string, number>()
  function word(text: string) {
    let n = keys.get(text)
    if (n === undefined) {
      n = vocabulary.length
      keys.set(text, n)
      vocabulary.push(text)
    }
    return n
  }
  function item(p: Chapter) {
    return {
      label: word(p.title),
      value: p.figure,
      note: word(p.note),
      args: p.values,
      people: p.people.flatMap((id) => (index.has(id) ? [index.get(id)!] : [])),
      tone: p.color,
      awards: p.awards?.map(word),
    }
  }
  const pages: Record<string, ReturnType<typeof item>[]> = Object.fromEntries(
    [...intervals].flatMap(([k, matches]) => {
      const table = standings(g.players, matches)
      return [
        [k, chapters(table, k, matches, finals, goals).map(item)],
        [k + '-me', chapters(table, k, matches, finals, goals, me).map(item)],
      ] as const
    }),
  )
  return { vocabulary, pages }
}
