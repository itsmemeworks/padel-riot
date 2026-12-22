import {
  type Group,
  type Booking,
  type Game,
  localTime,
  zone,
  shift,
  possibleStarts,
  playtomicKey,
} from './model.js'

// Follow the venue's calendar, not a 168-hour duration. The caller still
// checks missing/repeated minutes before a booking can be sent.
export function rematch(m: Booking, now: number): Booking {
  const timeZone = m.timeZone ?? zone
  const today = localTime(now, timeZone).day
  const diff = (Date.parse(today) - Date.parse(m.day)) / 86400000
  const day = shift(m.day, 7 * Math.max(1, Math.ceil(diff / 7)))
  const b = {
    timeZone,
    day,
    time: m.time,
    minutes: m.minutes,
    venue: m.venue,
    court: '',
    link: '',
    later: false,
  }
  if (day === today && (possibleStarts(b)[0] ?? 0) <= now) b.day = shift(day, 7)
  return b
}
export function conflict(g: Group, b: Booking, exclude?: string): Game | undefined {
  const ref = playtomicKey(b.link)
  const at = possibleStarts(b)[b.later ? 1 : 0]
  return g.games.find(
    (m) =>
      !m.cancelled && m.id !== exclude && ((ref && playtomicKey(m.link) === ref) || m.starts === at),
  )
}
export const openPolls = (g: Group, now: number) =>
  (g.polls ?? []).filter((p) => p.starts > now).sort((a, b) => a.starts - b.starts)
export function availability(g: Group, now: number, id: string) {
  const poll = openPolls(g, now).find((p) => p.id === id)
  if (!poll) return
  const { day, time, timeZone, minutes, later, venue } = poll
  return { day, time, timeZone, minutes, later, venue, court: '', link: '' }
}
