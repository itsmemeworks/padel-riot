import { CHAMPION_WINDOW, confirmed, due, latestTitle, type Group } from './model.js'
import { nextWindow, openWindows } from './windows.js'
import { closes, pendingSwap, windowFor } from './standby.js'

// Some views change at a deadline without a write. Derive one wake-up
// from the last server snapshot so a wrong phone clock can't open a pick.
export function nextChange(g: Group, after: number) {
  let next = Infinity
  const consider = (time?: number) => {
    if (time && time > after && time < next) next = time
  }
  consider(g.cups[0]?.finale?.at)
  const finale = latestTitle(g, after)?.finale
  if (finale && !finale.superseded) consider(finale.at + CHAMPION_WINDOW)
  for (const poll of g.polls ?? []) consider(poll.starts)
  for (const zone of new Set(openWindows(g, after).map((p) => p.timeZone)))
    consider(nextWindow(after, zone))
  for (const m of g.games) {
    if (m.cancelled || confirmed(m, after)) continue
    if (m.score) {
      if (m.review && !m.review.change) consider(due(m))
      continue
    }
    consider(m.starts)
    consider(m.starts + m.minutes * 60_000)
    if (m.reserve) {
      consider(closes(m))
      consider(windowFor(m, after)?.until)
    }
    if (m.swap && pendingSwap(m, after)) consider(m.swap.at + 10 * 60_000)
  }
  return Number.isFinite(next) ? next : undefined
}
