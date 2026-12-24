import {
  type AvailabilityPoll,
  type Booking,
  type Group,
  type ID,
  active,
  localTime,
  possibleStarts,
  requireOK,
  shift,
  uid,
  zone,
} from './model.js'
import { openPolls } from './schedule.js'

// Slot keys are calendar dates in the squad's zone. Hours are local court
// times, even across weekends when the clocks change.
export const parts = ['am', 'pm', 'eve'] as const
export type Part = (typeof parts)[number]
export const pollDays = 31
export const slotKey = (day: string, part: Part) => day + '-' + part
export const partFor = (time: string): Part => (time < '12:00' ? 'am' : time < '17:00' ? 'pm' : 'eve')
const examples = { am: '09:00', pm: '14:00', eve: '19:00' }
export function validDay(day: string) {
  return /^20\d\d-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && shift(day, 0) === day
}
export function dayRange(from: string, to: string) {
  if (!validDay(from) || !validDay(to) || to < from || to > shift(from, pollDays - 1)) return []
  const result = []
  for (let day = from; day <= to; day = shift(day, 1)) result.push(day)
  return result
}
export function pollRange(now: number, timeZone = zone) {
  const today = localTime(now, timeZone).day
  return { today, from: shift(today, 1), to: shift(today, 7) }
}
export function nextWindow(now: number, timeZone: string) {
  const { day, time } = localTime(now, timeZone)
  const part = partFor(time)
  const next = part === 'eve' ? shift(day, 1) : day
  const end = part === 'am' ? '12:00' : part === 'pm' ? '17:00' : '00:00'
  // A handful of time zones skip midnight.
  return (
    possibleStarts({ day: next, time: end, timeZone })[0] ??
    possibleStarts({ day: next, time: '01:00', timeZone })[0]
  )
}

export type GameSlot = { key: string; day: string; part: Part; time: string; players: ID[] }
type Dates = Pick<AvailabilityPoll, 'from' | 'to' | 'timeZone'>
export function timeSlots(range: Dates, now: number): GameSlot[] {
  const here = localTime(now, range.timeZone)
  const slots: GameSlot[] = []
  const current = partFor(here.time)
  for (const day of dayRange(range.from, range.to)) {
    if (day < here.day) continue
    for (const part of parts) {
      let time = examples[part]
      if (day === here.day) {
        if (parts.indexOf(part) < parts.indexOf(current)) continue
        if (part === current && time <= here.time) {
          // A starting suggestion only. The exact time still has to be confirmed.
          const mins = Number(here.time.slice(0, 2)) * 60 + Number(here.time.slice(3))
          const last = (part === 'am' ? 12 : part === 'pm' ? 17 : 24) * 60 - 1
          if (mins >= last) continue
          const n = Math.min(last, (Math.floor(mins / 15) + 1) * 15)
          time = String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
        }
      }
      slots.push({ key: slotKey(day, part), day, part, time, players: [] })
    }
  }
  return slots
}
export const pollsFull = (g: Group, now: number) =>
  openWindows(g, now).length + openPolls(g, now).length >= 8

export function openWindows(g: Group, now: number) {
  // Only the last possible start matters for expiry. Avoid building up to
  // 93 slots per poll on every sync, receipt or other squad write.
  const clocks = new Map<string, ReturnType<typeof localTime>>()
  return (g.windows ?? []).filter((p) => {
    const here = clocks.get(p.timeZone) ?? localTime(now, p.timeZone)
    clocks.set(p.timeZone, here)
    return p.to > here.day || (p.to === here.day && here.time < '23:59')
  })
}
export function windowResults(g: Group, poll: AvailabilityPoll, now: number) {
  const slots = timeSlots(poll, now)
  const byKey = new Map(slots.map((s) => [s.key, s]))
  const pending: ID[] = [],
    unavailable: ID[] = []
  for (const { id } of active(g)) {
    const votes = poll.votes[id]
    if (!votes) {
      pending.push(id)
      continue
    }
    const available = votes.filter((key) => byKey.has(key))
    if (!available.length) unavailable.push(id)
    for (const key of available) byKey.get(key)!.players.push(id)
  }
  const best = slots.filter((s) => s.players.length).sort((a, b) => b.players.length - a.players.length)
  return { slots, best, pending, unavailable }
}
export function ballot(range: Dates, now: number, choices: string[]) {
  const allowed = timeSlots(range, now).map((s) => s.key)
  const chosen = new Set(choices)
  requireOK(
    chosen.size === choices.length && choices.every((v) => allowed.includes(v)),
    'Check your times. A slot may have passed.',
  )
  return allowed.filter((k) => chosen.has(k))
}
export function newWindow(g: Group, me: ID, now: number, from: string, to: string, choices?: string[]) {
  const timeZone = g.settings.timeZone ?? zone
  const open = openWindows(g, now)
  requireOK(
    from >= localTime(now, timeZone).day && dayRange(from, to).length,
    'Choose up to 31 days starting today or later.',
  )
  requireOK(
    !open.some((p) => p.from === from && p.to === to && p.timeZone === timeZone),
    'There’s already a poll for these dates.',
  )
  const p: AvailabilityPoll = { id: uid(), by: me, timeZone, from, to, votes: {} }
  requireOK(timeSlots(p, now).length, 'Choose a future time.')
  if (choices) p.votes[me] = ballot(p, now, choices)
  g.windows = [p, ...open]
  return p
}
export function removeFromPolls(g: Group, id: ID) {
  if (g.polls) g.polls = g.polls.filter((p) => p.by !== id)
  if (g.windows) g.windows = g.windows.filter((p) => p.by !== id)
  for (const p of [...(g.polls ?? []), ...(g.windows ?? [])]) delete p.votes[id]
}
export function windowBooking(g: Group, p: AvailabilityPoll, s: GameSlot): Booking {
  return {
    day: s.day,
    time: s.time,
    timeZone: p.timeZone,
    minutes: 90,
    venue: g.settings.venue,
    court: '',
    link: '',
  }
}
export function fitsSlot(b: Booking, p: AvailabilityPoll, key: string) {
  return (b.timeZone ?? zone) === p.timeZone && slotKey(b.day, partFor(b.time)) === key
}
