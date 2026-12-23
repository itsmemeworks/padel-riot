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
type Court = Pick<Booking, 'court' | 'venue'> & { secondCourt?: string }
const canonical = (value: string) => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

// A linked booking holds both names until it splits. An unnamed court
// still conflicts at the same venue so the same booking cannot slip in twice.
export function sameCourt(a: Court, b: Court) {
  if (canonical(a.venue) !== canonical(b.venue)) return false
  const left = [a.court, a.secondCourt].map((v) => canonical(v || ''))
  return (
    !left[0] ||
    !canonical(b.court) ||
    [b.court, b.secondCourt].some((v) => v && left.includes(canonical(v)))
  )
}
export function conflict(
  g: Group,
  b: Booking & { secondCourt?: string; starts?: number },
  exclude?: string,
): Game | undefined {
  const ref = playtomicKey(b.link)
  const at = b.starts ?? possibleStarts(b)[b.later ? 1 : 0]
  return g.games.find(
    (m) =>
      !m.cancelled &&
      m.id !== exclude &&
      ((ref && playtomicKey(m.link) === ref) || (m.starts === at && sameCourt(m, b))),
  )
}

// A linked session has one RSVP list. Independent bookings have separate
// lists, even if the club and the wall clock time are the same.
export function otherCourt(g: Group, m: Game, ids: string[]) {
  return g.games.find(
    (peer) =>
      !peer.cancelled &&
      peer.starts === m.starts &&
      peer.id !== m.id &&
      m.session?.other !== peer.id &&
      ids.some((id) => id && (peer.slots.includes(id) || (!peer.score && peer.answers[id]))),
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
