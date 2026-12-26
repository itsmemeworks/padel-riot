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
// Find the actual edges of a skipped interval, rather than guessing +1h.
// Only offer times on the requested date. Skipped days and malformed fields
// must go back to the date picker.
export function clockGap(b: CourtTime) {
  const t = asUTC(b)
  const tz = b.timeZone ?? zone
  if (
    !Number.isFinite(t) ||
    !validZone(tz) ||
    possibleStarts(b).length ||
    new Date(t).toISOString().slice(0, 16) !== b.day + 'T' + b.time
  )
    return
  const early = offset(t - 86400000, tz)
  const late = offset(t + 86400000, tz)
  if (early >= late) return
  let l = (t - late) / 60000
  let r = (t - early) / 60000
  while (r - l > 1) {
    const mid = Math.floor((l + r) / 2)
    if (offset(mid * 60000, tz) === early) l = mid
    else r = mid
  }
  const edge = r * 60000
  const hm = (ms: number) => new Date(ms).toISOString().slice(11, 16)
  const from = hm(edge + early)
  const until = hm(edge + late)
  const before = hm(edge + early - 1800000)
  if (
    from > until ||
    b.time < from ||
    b.time >= until ||
    before >= from ||
    !possibleStarts({ ...b, time: before }).length ||
    !possibleStarts({ ...b, time: until }).length
  )
    return
  return { from, until, before }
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
