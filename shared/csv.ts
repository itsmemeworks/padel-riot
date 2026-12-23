import Papa from 'papaparse'
import { sameCourt } from './schedule.js'
import {
  active,
  zone,
  kickoff,
  scoreError,
  name,
  requireOK,
  playtomicKey,
  scoreLine,
  type Game,
  type Group,
  type Score,
} from './model.js'
import { move, type HistoryEntry } from './schema.js'
const legacy = [
  'Date',
  'Time',
  'Minutes',
  'Venue',
  'Court',
  'Player A1',
  'Player A2',
  'Player B1',
  'Player B2',
  'Score',
  'Timed',
  'Playtomic',
]
export const columns = [...legacy, 'Time zone', 'Occurrence']
export function exportCSV(g: Group, games: Game[]) {
  const rows = games
    .filter((m) => m.score)
    .map((m) => [
      m.day,
      m.time,
      m.minutes,
      m.venue,
      m.court,
      ...m.slots.map((i) => name(g, i)),
      scoreLine(m.score!),
      m.score!.timed ? 'yes' : 'no',
      m.link,
      m.timeZone ?? zone,
      m.later ? '2' : '',
    ])
  return Papa.unparse([columns, ...rows], { escapeFormulae: true })
}
export function parseScore(raw: string, timed = ''): Score {
  const chunks = raw.trim().split(/[\s,;]+/)
  const sets = chunks.map((t) => {
    const m = t.match(/^(?:\[(\d{1,2})[-–:](\d{1,2})\]|(\d{1,2})[-–:](\d{1,2}))$/)
    requireOK(m, 'Use set scores like 6-3 4-6 [10-8].')
    return [Number(m[1] || m[3]), Number(m[2] || m[4])] as [number, number]
  })
  requireOK(
    !chunks.slice(0, 2).some((c) => c.includes('[')),
    'Only the third set can be a match tie-break.',
  )
  requireOK(/^(?:yes|no|true|false|1|0|)$/i.test(timed), 'Use yes or no in Timed.')
  const s = { sets, timed: /^(?:yes|true|1)$/i.test(timed), tiebreak: !!chunks[2]?.startsWith('[') }
  const err = scoreError(s)
  requireOK(!err, err)
  return s
}
export function parseCSV(raw: string, g: Group, now: number): HistoryEntry[] {
  requireOK(new TextEncoder().encode(raw).length <= 180000, 'Choose a CSV smaller than 180 KB.')
  const csv = Papa.parse<string[]>(raw.trim(), { skipEmptyLines: 'greedy', delimiter: ',' })
  requireOK(!csv.errors.length, 'Check the CSV quotes and commas.')
  const [keys, ...rows] = csv.data
  requireOK(
    [legacy, columns].some(
      (list) => keys?.map((s) => s.trim().toLowerCase()).join('|') === list.join('|').toLowerCase(),
    ),
    'Use all the columns in the downloadable template, in the same order.',
  )
  requireOK(rows.length > 0 && rows.length <= 100, 'Add between 1 and 100 rows.')
  const people = active(g)
  type Entry = Pick<Game, 'venue' | 'court' | 'secondCourt' | 'slots'>
  const starts = new Map<number, Entry[]>()
  function add(start: number, m: Entry) {
    const rows = starts.get(start) ?? []
    rows.push(m)
    starts.set(start, rows)
  }
  for (const m of g.games) if (!m.cancelled) add(m.starts, m)
  const links = new Set(
    g.games
      .filter((m) => !m.cancelled)
      .map((m) => playtomicKey(m.link))
      .filter(Boolean),
  )
  return rows.map((row, i) => {
    try {
      requireOK(row.length === keys.length, 'Check the number of columns.')
      const [day, time, length, venue, court, a, b, c, d, rawScore, timed, link, tz, occurrence] =
        row.map((v) => v.trim())
      const slots = [a, b, c, d].map((n) => {
        const p = people.find(
          (p) => p.name.normalize('NFKC').toLowerCase() === n.normalize('NFKC').toLowerCase(),
        )
        requireOK(p, 'Use the exact squad nickname for each player.')
        return p.id
      })
      requireOK(new Set(slots).size === 4, 'Choose four different players.')
      const score = parseScore(rawScore, timed)
      requireOK(
        !occurrence || ['1', '2'].includes(occurrence),
        'Use 1 or 2 for a repeated hour, or leave Occurrence blank.',
      )
      const booking = {
        timeZone: tz || g.settings.timeZone || zone,
        later: occurrence === '2',
        day,
        time,
        minutes: Number(length || 90),
        venue: venue || g.settings.venue,
        court,
        link,
      }
      const item = { booking, slots, score }
      requireOK(
        move.safeParse({ type: 'history', rows: [item] }).success,
        'Check the booking fields, date, time and link.',
      )
      const start = kickoff(booking)
      requireOK(start <= now, 'This match hasn’t started.')
      const ref = playtomicKey(link)
      const overlapping = starts
        .get(start)
        ?.some((m) => sameCourt(m, booking) || m.slots.some((id) => slots.includes(id)))
      requireOK(!overlapping && !(ref && links.has(ref)), 'Duplicate match.')
      add(start, { ...booking, slots })
      if (ref) links.add(ref)
      return item
    } catch (e) {
      throw Error('Row ' + (i + 2) + ' · ' + (e as Error).message)
    }
  })
}
