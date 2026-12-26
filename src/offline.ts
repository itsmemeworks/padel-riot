import { forgetSlate } from './pencil'
import { available, courtLabel, name, upcoming, type Board } from './display'

export const scheduleKey = 'riot:offline'

// A read-only fixture list. Never serialise the board, bookings or players:
// they contain invites, private conversations, photos and device details.
export function fixtures({ group, now }: Board) {
  const games = upcoming(group).filter((m) => m.starts + m.minutes * 60_000 > now)
  return {
    id: group.id,
    squad: group.name,
    palette: group.style?.palette,
    updated: now,
    games: games.slice(0, 4).map((m) => ({
      day: m.day,
      time: m.time,
      timeZone: m.timeZone,
      starts: m.starts,
      minutes: m.minutes,
      venue: m.venue,
      court: courtLabel(group, m),
      players: (m.slots.length ? m.slots : available(group, m)).map((id) => name(group, id)),
      paired: m.paired,
    })),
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
    return data
  } catch {
    return
  }
}
export function saveSchedule(board: Board) {
  try {
    localStorage.setItem(scheduleKey, JSON.stringify(fixtures(board)))
  } catch {
    /* The live app also works when storage is full or disabled. */
  }
}
export function forgetSchedule(id?: string) {
  forgetSlate(id)
  try {
    if (!id || id === lastSchedule()?.id) localStorage.removeItem(scheduleKey)
  } catch {
    /* No browser storage. */
  }
}
