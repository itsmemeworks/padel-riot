import { storyIndex } from '../shared/highlights.js'
import { active, confirmed, counts, localTime, name, type Board } from '../shared/model.js'
import { rosterAttendance } from '../shared/season.js'
import { pointsForCall, seasonTargets, periodGames, type Period } from '../shared/stats.js'
import type { Badge } from '../shared/badges.js'

// This is the detailed Stats response, requested separately from the paged
// match list. Indexing the roster once avoids repeating UUIDs in every frame
// of a long season. Use only the already filtered, signed-in player's board.
export function season({ group: g, now, me, away }: Board, goals: Badge[]) {
  const history = g.games
    .filter((m) => m.score && !m.cancelled && m.starts <= now && m.slots.length === 4)
    .sort((a, b) => a.starts - b.starts)
  const playing = active(g)
  const past = new Set(history.flatMap((m) => m.slots))
  const roster = g.players
    .filter((p) => !p.retired || past.has(p.id))
    .map((p) => ({ id: p.id, name: name(g, p.id), retired: p.retired || undefined }))
  const index = new Map(roster.map((p, i) => [p.id, i]))
  const fixture = new Map(history.map((m, i) => [m.id, i]))
  const results = history.map((m) => {
    const pending = !confirmed(m, now)
    // Only release the outcome of an already public prediction, never a
    // private choice, pending correction, chat, venue, booking or reply.
    const predictions: number[][] = []
    if (!pending) {
      let tally: ReturnType<typeof counts> | undefined
      for (const id of Object.keys(m.predictions)) {
        const i = index.get(id)
        if (i == null) continue
        const points = pointsForCall((tally ??= counts(m.score!)), m.predictions[id])
        predictions.push([i, points, Number(m.rested.includes(id))])
      }
    }
    return {
      id: m.id,
      day: m.day,
      minutes: m.minutes,
      four: m.slots.map((id) => index.get(id) ?? -1),
      sets: m.score!.sets,
      breaker: m.score!.tiebreak || undefined,
      pending: pending || undefined,
      tips: predictions.length ? predictions : undefined,
      // The signed-in player's own set call, only on a confirmed past result.
      // The older three-number tip format remains readable by existing apps.
      call: pending ? undefined : m.predictions[me]?.sets,
    }
  })
  // The catalogue arrives once in stats.badges. Per-person progress is a
  // tuple of count, personal best and result index (-1 means still chasing).
  const badges = seasonTargets(g, now)
  const progress = Object.fromEntries(
    playing.map((p) => [
      p.id,
      (p.id === me ? goals : badges(p.id)).map((t) => [
        t.count,
        t.best,
        t.game ? (fixture.get(t.game) ?? -1) : -1,
      ]),
    ]),
  )
  // Attendance is needed only in the confirmed player profile. Return
  // period totals, not individual booking replies, including for past seasons.
  const today = localTime(now, g.settings.timeZone).day
  const years = Array.from(new Set(history.map((m) => m.day.slice(0, 4)))).filter(
    (y) => y < today.slice(0, 4),
  )
  const ranges: Period[] = ['all', 'year', '90', '30', ...(years as Period[])]
  const official = g.games.filter((m) => confirmed(m, now))
  const players = roster.map((p) => p.id)
  const visits = Object.fromEntries(
    ranges.map((range) => {
      const games = periodGames(official, range, now, today)
      return [
        range,
        rosterAttendance(games, players).map((v, i) => ({
          ...v,
          away: away?.[players[i]]?.[range] ?? v.away,
        })),
      ]
    }),
  )
  return { today, roster, results, progress, visits, stories: storyIndex(g, now, me, goals, index) }
}
