import { sameName } from './identity.js'
import { occupied, usedCourts, letters } from './court-name.js'
import Papa from 'papaparse'
import { sameCourt } from './schedule.js'
import {
  active,
  zone,
  kickoff,
  scoreError,
  fullName,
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
const exampleFields = [0, 1, 5, 6, 7, 8, 9]
export const exampleColumns = exampleFields.map((i) => columns[i])
export class MissingColumn extends Error {
  readonly column: string
  constructor(column: string) {
    super('Add the missing “' + column + '” column.')
    this.column = column
  }
}
// Papa adds an apostrophe before formula-like fields. Quote a literal
// leading apostrophe too, so '=Sam and =Sam remain two distinct players.
const keepLiteral = (s: string) => (/^'+[=+@-]/.test(s) ? "'" + s : s)
const readLiteral = (s: string) => s.replace(/^'(?='*[=+@-])/, '')
export function exportCSV(g: Group, games: Game[]) {
  const rows = games
    .filter((m) => m.score)
    .map((m) => [
      m.day,
      m.time,
      m.minutes,
      keepLiteral(m.venue),
      keepLiteral(m.court),
      ...m.slots.map((i) => keepLiteral(fullName(g, i))),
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
const two = (n: string | number) => String(n).padStart(2, '0')

function sheetDate(raw: string) {
  const value = raw.replace(/ 0?0:00(?::00)?$/, '')
  // Supported seasons are all after 1900. Excel's 1900 system counts
  // 1 January 1970 as day 25569. Keep calendar dates out of local time.
  if (/^\d{5}(?:[.,]0+)?$/.test(value))
    return new Date((parseInt(value, 10) - 25569) * 86400000).toISOString().slice(0, 10)
  const iso = value.match(/^(20\d\d)([./-])(\d\d?)\2(\d\d?)$/)
  if (iso) return [iso[1], two(iso[3]), two(iso[4])].join('-')
  const european = value.match(/^(\d\d?)([./-])(\d\d?)\2((?:20)?\d\d)$/)
  if (!european) return raw
  return ['20' + european[4].slice(-2), two(european[3]), two(european[1])].join('-')
}

function sheetTime(raw: string) {
  // Excel can also save a time as a fraction of a day. Permit floating
  // point noise, but never round a different time to a valid booking.
  if (/^0[.,]\d+$/.test(raw)) {
    const value = Number(raw.replace(',', '.')) * 1440,
      minutes = Math.round(value)
    if (minutes < 1440 && Math.abs(value - minutes) < 0.00001)
      return two(Math.floor(minutes / 60)) + ':' + two(minutes % 60)
  }
  const time = raw.match(/^(\d\d?)[:.]([0-5]\d)(?::00)?\s*([ap]m)?$/i)
  if (!time) return raw
  let hour = Number(time[1])
  if (time[3]) {
    if (hour < 1 || hour > 12) return raw
    hour = (hour % 12) + (/^p/i.test(time[3]) ? 12 : 0)
  }
  return two(hour) + ':' + time[2]
}

// The editable sheet and its suggestions live only in the current tab. Only
// validated HistoryEntries pass through the existing import operation.
export type SheetRow = {
  line: number
  fields: string[]
  width: number
  players?: Partial<Record<number, string>>
  excluded?: boolean
}
export type RowCheck = {
  line: number
  state: 'valid' | 'problem' | 'skipped' | 'repeat'
  entry?: HistoryEntry
  field?: number
  suggestion?: string
  problem?: string
}

export function readSheet(raw: string): SheetRow[] {
  requireOK(new TextEncoder().encode(raw).length <= 180000, 'Choose a CSV smaller than 180 KB.')
  // The required header has no punctuation. Choosing from that row
  // prevents names, quoted venues and decimal commas skewing detection.
  const text = raw.replace(/^\uFEFF/, '').replace(/^[ \r\n]+|[ \r\n]+$/g, '')
  const hint = text.match(/^"?sep=([,;])"?[ \t]*(?:\r\n|\r|\n)/i)
  const body = text.slice(hint?.[0].length ?? 0)
  const header = body.split(/[\r\n]/, 1)[0]
  const delimiter = hint?.[1] ?? (header.includes('\t') ? '\t' : header.includes(';') ? ';' : ',')
  const csv = Papa.parse<string[]>(body, { skipEmptyLines: 'greedy', delimiter })
  requireOK(!csv.errors.length, 'Check the CSV quotes and separators.')
  const [keys, ...rows] = csv.data
  const names = (keys ?? []).map((v) => v.trim().toLowerCase())
  const matches = (list: string[]) =>
    names.length === list.length && list.every((name, i) => name.toLowerCase() === names[i])
  const compact = matches(exampleColumns)
  if (!compact && !matches(legacy) && !matches(columns)) {
    // Don't guess a player's column or repeat arbitrary spreadsheet content
    // in an error. Identify a single omitted header only if every other one fits.
    for (const list of [exampleColumns, legacy, columns]) {
      if (list.length !== names.length + 1) continue
      const missing = list.find((_, i) => matches(list.filter((_, k) => i !== k)))
      if (missing) throw new MissingColumn(missing)
    }
    requireOK(false, 'Use all the columns in the downloadable template, in the same order.')
  }
  requireOK(rows.length > 0, 'Add between 1 and 100 rows.')
  requireOK(
    rows.length <= 100,
    'Split your results into files of up to 100 matches. Keep the header row in each file.',
  )
  return rows.map((fields, i) => ({
    line: i + 2,
    // Expand with blanks for the optional booking fields, just as a player
    // would leave them in a full template. Keep malformed row lengths visible.
    fields: compact ? [...fields.slice(0, 2), '', '', '', ...fields.slice(2), '', '', '', ''] : fields,
    width: compact ? columns.length : keys.length,
  }))
}

// A short, unambiguous near miss is a suggestion only. Explicit selection is
// required, even for a missing accent. Never feed an entire pasted file into
// the distance calculation.
function nearby(name: string, people: ReturnType<typeof active>) {
  if (!name || name.length > 192) return
  const units = (s: string) => letters(s.normalize('NFKC').toLowerCase())
  const a = units(name)
  if (!a.length || a.length > 22) return
  const limit = a.length > 5 ? 2 : 1
  let best = limit + 1,
    id: string | undefined
  for (const person of people) {
    const distance = (value: string) => {
      const b = units(value)
      if (Math.abs(b.length - a.length) > limit) return limit + 1
      let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
      for (const [i, x] of a.entries()) {
        const next = [i + 1]
        for (const [j, y] of b.entries())
          next.push(Math.min(prev[j + 1] + 1, next[j] + 1, prev[j] + Number(x !== y)))
        prev = next
      }
      return prev[b.length]
    }
    const score = Math.min(
      distance(person.name),
      person.courtName ? distance(person.courtName) : Infinity,
    )
    if (score < best) {
      best = score
      id = person.id
    } else if (score === best) id = undefined
  }
  return id
}

export function inspectRows(rows: SheetRow[], g: Group, now: number): RowCheck[] {
  const people = active(g)
  type Entry = Pick<Game, 'venue' | 'court' | 'secondCourt' | 'slots' | 'score'>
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
  return rows.map(({ fields: row, line, width, players, excluded }): RowCheck => {
    if (excluded) return { line, state: 'skipped' }
    let field: number | undefined
    let suggestion: string | undefined
    try {
      requireOK(row.length === width, 'Check the number of columns.')
      const [day, time, length, venue, court, a, b, c, d, rawScore, timed, link, tz, occurrence] =
        row.map((v) => v.trim())
      const slots = [a, b, c, d].map((n, i) => {
        field = 5 + i
        const set = players?.[field]
        if (set !== undefined) {
          requireOK(
            people.some((p) => p.id === set),
            'Use the exact squad nickname for each player.',
          )
          return set
        }
        const match = (value: string) => {
          const full = people.find((p) => sameName(p.name, value))
          const court = people.find((p) => occupied(value, usedCourts([p])))
          requireOK(
            !full || !court || full.id === court.id,
            'That matches two players. Use a different name for this player.',
          )
          return full ?? court
        }
        const p = match(readLiteral(n)) ?? match(n)
        if (!p) suggestion = nearby(readLiteral(n), people)
        requireOK(p, 'Use the exact squad nickname for each player.')
        return p.id
      })
      field = slots.findIndex((p, i) => slots.indexOf(p) !== i) + 5
      requireOK(new Set(slots).size === 4, 'Choose four different players.')
      field = 9
      const score = parseScore(rawScore, timed)
      field = 13
      requireOK(
        !occurrence || ['1', '2'].includes(occurrence),
        'Use 1 or 2 for a repeated hour, or leave Occurrence blank.',
      )
      field = undefined
      const booking = {
        timeZone: tz || g.settings.timeZone || zone,
        later: occurrence === '2',
        day: sheetDate(day),
        time: sheetTime(time),
        minutes: Number(length || 90),
        venue: readLiteral(venue) || g.settings.venue,
        court: readLiteral(court),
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
      const existing = starts.get(start) ?? []
      const overlap = existing.some(
        (m) => sameCourt(m, booking) || m.slots.some((id) => slots.includes(id)),
      )
      // The same court or the same people at that time might instead be a
      // correction. Don't silently discard a changed score or a new four.
      if (
        existing.some(
          (m) =>
            m.score &&
            m.venue === booking.venue &&
            m.court === booking.court &&
            m.slots.every((p, i) => p === slots[i]) &&
            m.slots.length === 4 &&
            scoreLine(m.score) === scoreLine(score) &&
            !!m.score.timed === score.timed,
        )
      ) {
        return { line, state: 'repeat', problem: 'Duplicate match.' }
      }
      requireOK(!overlap && !(ref && links.has(ref)), 'Duplicate match.')
      add(start, { ...booking, slots, score })
      if (ref) links.add(ref)
      return { line, state: 'valid', entry: item }
    } catch (e) {
      return { line, state: 'problem', problem: (e as Error).message, field, suggestion }
    }
  })
}

// Preserve the original strict contract for callers without a review step.
export function parseCSV(raw: string, g: Group, now: number): HistoryEntry[] {
  return inspectRows(readSheet(raw), g, now).map((row) => {
    if (!row.entry) throw Error('Row ' + row.line + ' · ' + row.problem)
    return row.entry
  })
}
