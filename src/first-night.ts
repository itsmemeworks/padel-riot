import {
  type Board,
  type Group,
  type ID,
  history,
  active,
  upcoming,
  localTime,
  confirmed,
} from '../shared/model'
import { openWindows, windowResults } from '../shared/windows'
import { openPolls } from '../shared/schedule'
import { readSlate, matchChalk } from './pencil'
import type { Moment } from './court-layout'
export { matchChalk, tidyMate, readSlate, writeSlate, forgetSlate } from './pencil'
export const practiceRace = [
  [100, 100, 0, 0],
  [100, 50, 50, 0],
  [67, 67, 33, 33],
  [75, 50, 50, 25],
  [60, 60, 40, 40],
  [50, 67, 50, 33],
  [57, 71, 43, 29],
]
// A question about one time and a range of nights have different reply
// formats. Choose between them using active, explicit replies only.
export function homeAvailability(g: Group, me: ID, now: number) {
  const people = active(g)
  const options = [
    ...openPolls(g, now).map((vote) => ({
      vote,
      times: undefined,
      yes: people.filter((p) => vote.votes[p.id] === true),
    })),
    ...openWindows(g, now).map((p) => {
      const results = windowResults(g, p, now)
      const ids = results.best[0]?.players ?? []
      return {
        vote: undefined,
        times: { p, ...results },
        yes: people.filter((player) => ids.includes(player.id)),
      }
    }),
  ]
  function priority(option: (typeof options)[number]) {
    const poll = option.vote ?? option.times.p
    const ready = option.yes.length >= 4
    const canBook = g.owner === me || poll.by === me
    return ready ? (canBook ? 3 : 2) : poll.votes[me] === undefined ? 1 : 0
  }
  options.sort((a, b) => priority(b) - priority(a) || b.yes.length - a.yes.length)
  return options.at(0)
}

export function firstNight(b: Board) {
  const { group: g, now, me } = b
  const players = active(g),
    mine = g.owner === me,
    results = history(g, now)
  const fresh = !results.some((m) => m.slots.includes(me))
  const live = upcoming(g)
  const check = g.games.find(
    (m) => m.score && !m.cancelled && !confirmed(m, now) && m.slots.includes(me),
  )
  const played = live.findLast(
    (m) => m.starts + m.minutes * 60000 <= now && (m.slots.includes(me) || mine),
  )
  const m = check ?? played ?? live.find((m) => m.starts + m.minutes * 60000 > now)
  const today = m && (m.starts <= now || m.day === localTime(now, m.timeZone).day)
  const question = homeAvailability(g, me, now)
  const { times, vote } = question ?? {}
  const day = times?.best[0]
  const gate = mine ? [...b.pending].sort((a,b)=>a.until-b.until)[0] : undefined
  const slate = readSlate(b)
  const pencilled = slate.mates.map((x) => x.trim()).filter(Boolean)
  const picture =
    gate && gate.name
      ? matchChalk({ mates: pencilled, knew: [] }, [{ ...gate }]).mates.slice(0, 2)
      : pencilled
  const invite = b.inviteUntil && b.inviteUntil > now ? b.inviteUntil - 48 * 3600000 : slate.sent
  const scene = check
    ? 'check'
    : played
      ? 'score'
      : today
        ? 'tonight'
        : m
          ? 'booked'
          : question && question.yes.length >= 4
            ? 'works'
            : times || vote
              ? 'asking'
              : results.length
                ? 'busy'
                : players.length >= 4
                  ? 'four'
                  : gate
                    ? 'gate'
                    : players.length > 1
                      ? 'two'
                      : invite && now - invite >= 86400000
                        ? 'stuck'
                        : slate.sent
                          ? 'sent'
                          : pencilled.length >= 3
                            ? 'alone'
                            : 'blank'
  const moment: Moment =
    scene === 'alone' || scene === 'stuck' || scene === 'blank' || scene === 'sent'
      ? 'find'
      : scene === 'two' || scene === 'gate'
        ? 'five'
        : scene === 'four' || scene === 'works' || scene === 'check'
          ? 'agree'
          : scene === 'booked'
            ? 'teams'
            : scene === 'tonight' || scene === 'score'
              ? 'court'
              : 'replies'
  return {
    scene,
    moment,
    picture,
    players,
    gate,
    times,
    question,
    vote,
    day,
    mine,
    fresh,
    m,
    results,
    slate,
    pencilled,
  }
}
