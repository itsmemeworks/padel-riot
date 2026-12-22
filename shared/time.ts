// Legacy matches were entered in London time. Never reinterpret them using
// a new squad preference or the current viewer's location.
export const zone = 'Europe/London'
export type CourtTime = { day: string; time: string; timeZone?: string; later?: boolean }
const clocks = new Map<string, Intl.DateTimeFormat>()
function clock(timeZone: string) {
  const cached = clocks.get(timeZone)
  if (cached) return cached
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  if (clocks.size >= 64) clocks.delete(clocks.keys().next().value!)
  clocks.set(timeZone, formatter)
  return formatter
}
export function validZone(s: string) {
  // Only named zones can follow future daylight-saving changes.
  if (!/^(?:UTC|GMT|[A-Za-z][A-Za-z_+-]*(?:\/[A-Za-z0-9_+-]+){1,3})$/.test(s) || s.length > 64)
    return false
  try {
    clock(s)
    return true
  } catch {
    return false
  }
}
export function deviceZone() {
  const s = Intl.DateTimeFormat().resolvedOptions().timeZone
  return s && validZone(s) ? s : zone
}
export function localTime(ms = Date.now(), timeZone = zone) {
  const parts = Object.fromEntries(
    clock(timeZone)
      .formatToParts(ms)
      .map((p) => [p.type, p.value]),
  )
  return {
    day: parts.year + '-' + parts.month + '-' + parts.day,
    time: parts.hour + ':' + parts.minute,
  }
}
const asUTC = (b: CourtTime) => Date.parse(b.day + 'T' + b.time + ':00Z')
const offset = (at: number, timeZone: string) =>
  asUTC(localTime(at, timeZone)) - Math.floor(at / 60000) * 60000

// Probe both sides of a potential transition, then verify each candidate.
// No assumption about whole hours, hemisphere or the size of the clock change.
// A gap has no candidates. A repeated minute has two, in chronological order.
export function possibleStarts({ day, time, timeZone = zone }: CourtTime) {
  const naive = asUTC({ day, time })
  if (!Number.isFinite(naive) || !validZone(timeZone)) return []
  const offsets = new Set([-86400000, 0, 86400000].map((n) => offset(naive + n, timeZone)))
  return [...offsets]
    .map((n) => naive - n)
    .filter((at) => {
      const wall = localTime(at, timeZone)
      return wall.day === day && wall.time === time
    })
    .sort((a, b) => a - b)
}
export function wallAt(at: number, timeZone = zone): CourtTime {
  const wall = { ...localTime(at, timeZone), timeZone }
  return possibleStarts(wall)[1] === Math.floor(at / 60000) * 60000 ? { ...wall, later: true } : wall
}
export function utcLabel(at: number, timeZone = zone) {
  const mins = offset(at, timeZone) / 60000
  const hh = Math.floor(Math.abs(mins) / 60)
  const mm = Math.abs(mins % 60)
  return (
    'UTC' + (mins ? (mins > 0 ? '+' : '−') + hh + (mm ? ':' + String(mm).padStart(2, '0') : '') : '')
  )
}
export const ukZone = (s: string) => /^(Europe\/London|Europe\/Belfast|GB|GB-Eire)$/.test(s)
export const city = (timeZone = zone) =>
  ukZone(timeZone) ? 'UK time' : timeZone.split('/').at(-1)!.replaceAll('_', ' ')
export function startLabel(b: CourtTime & { starts?: number }) {
  const repeated = possibleStarts(b)
  const start = b.starts ?? repeated[b.later ? 1 : 0]
  return (
    b.time +
    ' · ' +
    city(b.timeZone) +
    (start !== undefined && repeated.length === 2 ? ' (' + utcLabel(start, b.timeZone) + ')' : '')
  )
}
export function timeLabel(b: CourtTime & { starts?: number; minutes: number }) {
  const start = b.starts ?? possibleStarts(b)[b.later ? 1 : 0]
  if (start === undefined || !(b.minutes > 0 && b.minutes <= 300)) return b.time
  const end = start + b.minutes * 60000
  const finish = localTime(end, b.timeZone)
  const from = utcLabel(start, b.timeZone)
  const to = utcLabel(end, b.timeZone)
  const date = finish.day === b.day ? '' : finish.day > b.day ? ' (+1)' : ' (−1)'
  return (
    b.time + (from === to ? '' : ' ' + from) + ' – ' + finish.time + date + (from === to ? '' : ' ' + to)
  )
}
