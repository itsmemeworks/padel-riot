import {
  hasFour,
  player,
  uid,
  requireOK,
  type ID,
  type Group,
  type Game,
  type Substitution,
} from './model.js'

export const windowMs = 5 * 60_000
export const closes = (m: Game) => m.starts - (m.reserve?.cutoff ?? 0) * 60_000
// The same stored queue and clock drive the countdown on every device.
// A closed browser never holds up the person behind it.
export function windowFor(m: Game, at: number) {
  const offer = m.reserve?.offer
  if (!offer || m.cancelled || m.score || hasFour(m) || at < offer.at || at >= closes(m)) return
  const index = Math.floor((at - offer.at) / windowMs)
  const id = offer.queue[index]
  if (!id || !m.waiting.includes(id) || !m.reserve?.willing.includes(id)) return
  return { id, key: offer.key, until: Math.min(closes(m), offer.at + (index + 1) * windowMs) }
}
export function updateWindows(m: Game, at: number) {
  const plan = m.reserve
  if (!plan) return
  const current = plan.offer
  const cutoff = closes(m)
  const index = current ? Math.max(0, Math.floor((at - current.at) / windowMs)) : 0
  const lapsed = new Set([...(plan.passed ?? []), ...(current?.queue.slice(0, index) ?? [])])
  if (lapsed.size) plan.passed = [...lapsed]
  plan.willing = plan.willing.filter((i) => m.waiting.includes(i) && !lapsed.has(i))
  const queue = m.waiting.filter((id) => plan.willing.includes(id))
  if (at >= cutoff || !queue.length || !m.slots.includes('')) {
    delete plan.offer
    if (hasFour(m)) delete plan.passed
    return
  }
  if (current && queue.includes(current.queue[index])) {
    // A later volunteer can't take a reserved window away from its holder.
    const active = current.queue[index]
    current.queue = [...current.queue.slice(0, index), active, ...queue.filter((id) => id !== active)]
  } else plan.offer = { at, queue, key: uid() }
}
export function volunteer(m: Game, me: ID, at: number, willing: boolean) {
  requireOK(m.reserve && m.waiting.includes(me) && at < closes(m), 'The reserve list is closed.')
  updateWindows(m, at)
  if (willing && !m.reserve.willing.includes(me)) {
    requireOK(
      !m.reserve.passed?.includes(me) && !m.reserve.offer?.queue.includes(me),
      'Your reserve window has closed.',
    )
    m.reserve.willing.push(me)
  }
  if (!willing) {
    m.reserve.willing = m.reserve.willing.filter((id) => id !== me)
    if (m.reserve.offer?.queue.includes(me))
      m.reserve.passed = [...new Set([...(m.reserve.passed ?? []), me])]
  }
  updateWindows(m, at)
}
export const canSwap = (m: Game, at: number) =>
  !!(
    m.paired &&
    !m.cancelled &&
    !m.score &&
    at >= m.starts &&
    at < m.starts + m.minutes * 60_000 &&
    !m.swap?.confirmedBy
  )
export const pendingSwap = (m: Game, at: number) =>
  canSwap(m, at) && m.swap && m.swap.at + 10 * 60_000 > at ? m.swap : undefined
export function proposeSwap(
  g: Group,
  m: Game,
  me: ID,
  at: number,
  seat: number,
  to: ID,
  reason: Substitution['reason'],
) {
  requireOK(canSwap(m, at) && !pendingSwap(m, at), 'A substitution is unavailable.')
  const from = m.slots[seat] || [...m.records].reverse().find((r) => r.four[seat])?.four[seat]
  requireOK(
    from && from !== me && me !== to && (g.owner === me || m.slots.includes(me)),
    'Ask another player on court or the organiser.',
  )
  requireOK(
    to !== from &&
      m.waiting.includes(to) &&
      m.answers[to] &&
      !m.slots.includes(to) &&
      player(g, to) &&
      !player(g, to)!.retired,
    'Choose a reserve who said yes.',
  )
  return (m.swap = { id: uid(), from, to, seat, by: me, at, reason })
}
