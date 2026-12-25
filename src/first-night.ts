import { type Board, history, active, upcoming, localTime, confirmed } from '../shared/model'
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
  const times = openWindows(g, now)
    .map((p) => ({ p, ...windowResults(g, p, now) }))
    .sort((a, b) => (b.best[0]?.players.length ?? 0) - (a.best[0]?.players.length ?? 0))[0]
  const day = times?.best[0]
  const vote = openPolls(g, now)[0]
  const gate = mine ? b.pending[0] : undefined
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
          : day?.players.length >= 4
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
