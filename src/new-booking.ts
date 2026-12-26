import { type Booking, type Game, zone, shift, localTime } from '../shared/model'
export function initialBooking(
  venue: string,
  now: number,
  defaultZone = zone,
  m?: Game,
  past = false,
): Booking {
  const timeZone = m ? (m.timeZone ?? zone) : defaultZone
  const { day, time, minutes, court, link } = m || {
    day: shift(localTime(now, timeZone).day, past ? -1 : 1),
    time: '19:00',
    minutes: 90,
    court: '',
    link: '',
  }
  return { day, time, timeZone, later: !!m?.later, minutes, court, link, venue: m?.venue || venue }
}
