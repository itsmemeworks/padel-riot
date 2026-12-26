import type { Booking, Game } from '../shared/model.js'

export type PriorReply = { squad: string; me: string; game: string; prior: boolean; current: boolean }

export function replyStillReversible(
  m: Game | undefined,
  step: PriorReply,
  squad: string,
  me: string,
  now: number,
) {
  return (
    !!m &&
    step.squad === squad &&
    step.me === me &&
    step.game === m.id &&
    step.current !== step.prior &&
    !m.score &&
    !m.cancelled &&
    m.starts > now &&
    !m.slots.length &&
    !m.session &&
    !m.paired &&
    m.answers[me] === step.current
  )
}

type Draft = { booking: Booking; second: string }
// Apply only independent edits. A time includes the day, duration and DST
// choice. A pair of court numbers is also a single decision. Never post here.
export function combineEdits(base: Draft, remote: Draft, local: Draft): Draft | undefined {
  const result = { booking: { ...remote.booking }, second: remote.second }
  let mine = false
  const groups = [
    ({ booking: b }: Draft) => [b.day, b.time, b.timeZone, b.later, b.minutes],
    ({ booking: b }: Draft) => [b.venue],
    ({ booking: b, second }: Draft) => [b.court, second],
    ({ booking: b }: Draft) => [b.link],
  ]
  for (const [i, group] of groups.entries()) {
    const [before, theirs, yours] = [base, remote, local].map((x) => JSON.stringify(group(x)))
    if (yours === theirs || before === yours) continue
    if (theirs !== before) return
    mine = true
    const b = local.booking
    switch (i) {
      case 0:
        Object.assign(result.booking, {
          day: b.day,
          time: b.time,
          timeZone: b.timeZone,
          later: b.later,
          minutes: b.minutes,
        })
        break
      case 1:
        result.booking.venue = b.venue
        break
      case 2:
        result.booking.court = b.court
        result.second = local.second
        break
      case 3:
        result.booking.link = b.link
        break
    }
  }
  return mine ? result : undefined
}
