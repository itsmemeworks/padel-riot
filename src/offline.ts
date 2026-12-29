import { markWatched, unopened } from './matchReveal'
import { checkSlates, forgetSlate } from './pencil'
import { available, courtLabel, name, upcoming, type Board, type RecordOfDraw } from './display'

export const scheduleKey = 'riot:offline'

// A read-only fixture list. Never serialise the board, bookings or players:
// they contain invites, private conversations, photos and device details.
export function fixtures({ group, now, me }: Board) {
  const games = upcoming(group).filter((m) => m.starts + m.minutes * 60_000 > now)
  return {
    id: group.id,
    squad: group.name,
    updated: now,
    games: games.slice(0, 4).map((m) => {
      const sealedDraw = unopened(m, me, now)
      return {
        day: m.day,
        time: m.time,
        timeZone: m.timeZone,
        starts: m.starts,
        minutes: m.minutes,
        venue: m.venue,
        court: courtLabel(group, m),
        players: sealedDraw
          ? []
          : (m.slots.length ? m.slots : available(group, m)).map((id) => name(group, id)),
        paired: m.paired,
        sealedDraw: sealedDraw as boolean | undefined,
      }
    }),
  }
}
type Schedule = ReturnType<typeof fixtures>

export function lastSchedule(id?: string): Schedule | undefined {
  try {
    const data = JSON.parse(localStorage.getItem(scheduleKey) ?? 'null') as Schedule | null
    if (
      !data ||
      (id && data.id !== id) ||
      typeof data.id !== 'string' ||
      typeof data.squad !== 'string' ||
      !Number.isFinite(data.updated) ||
      !Array.isArray(data.games) ||
      data.games.some(
        (m) =>
          !m ||
          !Number.isFinite(m.starts) ||
          !Array.isArray(m.players) ||
          m.players.length > 24 ||
          !m.players.every((p) => typeof p === 'string') ||
          ![m.day, m.time, m.court, m.venue].every((s) => typeof s === 'string'),
      )
    )
      return
    // Older cards don't say whether this player opened the draw. Keep
    // times and venues but avoid revealing a possible selection or pair.
    for (const m of data.games) {
      if (typeof m.sealedDraw !== 'boolean') m.sealedDraw = undefined
      if (m.sealedDraw || (m.sealedDraw === undefined && (m.paired || m.players.length === 4))) {
        m.players = []
        m.paired = false
      }
    }
    return data
  } catch {
    return
  }
}
// The picker needs only one civil date and time from each visited squad.
// The detailed offline view still holds a single squad, as before.
export const nightPrefix = 'riot:next-night:'
export function savedNight(id: string): { day: string; time: string; until: number } | undefined {
  try {
    const s = JSON.parse(localStorage.getItem(nightPrefix + id) ?? 'null')
    if (
      s &&
      Number.isFinite(s.until) &&
      s.until > Date.now() &&
      typeof s.day === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(s.day) &&
      Number.isFinite(Date.parse(s.day)) &&
      typeof s.time === 'string' &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)
    ) {
      return { day: s.day, time: s.time, until: s.until }
    }
  } catch {
    /* Storage is optional. */
  }
}
// A different tab can save a new fixture while the squad list is loading.
export function checkSchedules() {
  const slates = checkSlates()
  const nights = new Map<string, string>()
  let card: string | null = null
  try {
    card = localStorage.getItem(scheduleKey)
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(nightPrefix)) continue
      const value = localStorage.getItem(key)
      if (value !== null) nights.set(key, value)
    }
  } catch {
    /* A browser may block local storage. */
  }
  return (keep: ReadonlySet<string>) => {
    slates(keep)
    try {
      for (const [key, value] of nights) {
        const id = key.slice(nightPrefix.length)
        if ((!keep.has(id) || !savedNight(id)) && localStorage.getItem(key) === value)
          localStorage.removeItem(key)
      }
      const saved = lastSchedule()
      if (card !== null && (!saved || !keep.has(saved.id)) && localStorage.getItem(scheduleKey) === card)
        localStorage.removeItem(scheduleKey)
    } catch {
      /* Offline storage is optional. */
    }
  }
}
export function saveSchedule(board: Board) {
  const snapshot = fixtures(board)
  const next = snapshot.games[0]
  try {
    const key = nightPrefix + snapshot.id
    if (next)
      localStorage.setItem(
        key,
        JSON.stringify({ day: next.day, time: next.time, until: next.starts + next.minutes * 60_000 }),
      )
    else localStorage.removeItem(key)
  } catch {
    /* Keep the full offline schedule independent of this hint. */
  }
  try {
    localStorage.setItem(scheduleKey, JSON.stringify(snapshot))
  } catch {
    /* The live app also works when storage is full or disabled. */
  }
}
// A player can go offline immediately after watching or skipping the draw.
// Refuse to recreate a removed card or overwrite a later read or another squad.
export function rememberDraw(record: RecordOfDraw, board: Board, lastRead?: number) {
  if (record.group !== board.group.id) return
  markWatched(record, board.me)
  if (lastRead === undefined) return
  const saved = lastSchedule(board.group.id)
  if (saved?.updated === lastRead && saved.games.some((m) => m.sealedDraw))
    saveSchedule({ ...board, now: lastRead })
}

export function forgetSchedule(id?: string) {
  forgetSlate(id)
  try {
    if (id) localStorage.removeItem(nightPrefix + id)
    else {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(nightPrefix)) localStorage.removeItem(key)
      }
    }
  } catch {
    /* Disabled. */
  }
  try {
    if (!id || id === lastSchedule()?.id) localStorage.removeItem(scheduleKey)
  } catch {
    /* No browser storage. */
  }
}
