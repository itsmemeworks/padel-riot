import {
  hasFour,
  HOUR,
  localTime,
  possibleStarts,
  shift,
  zone,
  type ReservePlan,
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

// A yes records availability. Once the four are locked, only a place on court
// means playing. Later volunteers can be in reserve without earning a rest.
export function reservePosition(m: Pick<Game, 'slots' | 'waiting'>, id: ID) {
  if (!m.slots.length || m.slots.includes(id)) return
  const index = m.waiting.indexOf(id)
  if (index >= 0) return index + 1
}

// Use local calendar boundaries, even when a clock change makes the night
// nine or eleven hours long. The actual cutoff always wins.
function deadline(m: Game, start: number, timeZone: string) {
  const cutoff = closes(m)
  if (start >= cutoff) return cutoff
  const left = m.starts - start
  const duration = left >= 24 * HOUR ? HOUR : left >= 6 * HOUR ? HOUR / 2 : windowMs
  const { day, time } = localTime(start, timeZone)
  let remaining = duration
  if (time >= '08:00' && time < '22:00') {
    if (time < '21:00') return Math.min(cutoff, start + duration)
    const night = possibleStarts({ day, time: '22:00', timeZone })[0]
    if (!night || start + duration <= night) return Math.min(cutoff, start + duration)
    remaining -= night - start
  }
  const morning = possibleStarts({
    day: time < '08:00' ? day : shift(day, 1),
    time: '08:00',
    timeZone,
  })[0]
  return Math.min(cutoff, (morning ?? start) + remaining)
}

type Offer = NonNullable<ReservePlan['offer']>
// Store absolute deadlines once, so the next reserve can claim their turn
// without a timer running on the previous player's phone.
function schedule(m: Game, offer: Offer) {
  if (offer.ends) return offer.ends
  // Offers already in flight on upgrade have no saved deadlines.
  let start = offer.at
  return offer.queue.map(() => (start = deadline(m, start, m.timeZone ?? zone)))
}

function indexAt(ends: number[], at: number) {
  const next = ends.findIndex((end) => end > at)
  return next < 0 ? ends.length : next
}

export function windowFor(m: Game, at: number, viewer?: ID) {
  const offer = m.reserve?.offer
  if (!offer || m.cancelled || m.score || hasFour(m) || at < offer.at || at >= closes(m)) return
  const ends = schedule(m, offer)
  const index = indexAt(ends, at)
  const shared = index === offer.queue.length
  const id = shared ? viewer : offer.queue[index]
  if (!id || m.slots.includes(id) || !m.waiting.includes(id) || !m.reserve?.willing.includes(id)) return
  return { id, key: offer.key, until: shared ? closes(m) : ends[index], shared }
}

export function reserveTurn(m: Game, at: number, me: ID) {
  const offer = m.reserve?.offer
  const rank = offer?.queue.indexOf(me) ?? -1
  const ends = offer ? schedule(m, offer) : []
  const start = offer && rank >= 0 ? (rank === 0 ? offer.at : ends[rank - 1]) : undefined
  const current = windowFor(m, at, me)
  return {
    current: current?.id === me ? current : undefined,
    changeAt: current?.until,
    next: start !== undefined && start > at && start < closes(m) ? start : undefined,
    waiting: rank >= 0 && ends[rank] <= at && !current?.shared,
  }
}

// Describe the same seat that respond() will free, even if the player
// tapped the other court. This is a preview, never an offer or a claim.
export function departure(m: Game, me: ID, now: number, other?: Game) {
  const court = other?.slots.includes(me) ? other : m
  if (court.cancelled || court.score || court.starts <= now || !court.slots.includes(me)) return
  if (!court.waiting.length) return { kind: 'empty' as const }
  const plan = court.reserve
  if (!plan) return { kind: 'replace' as const, next: court.waiting[0] }
  if (now >= closes(court)) return { kind: 'closed' as const }
  const next = court.waiting.find((id) => plan.willing.includes(id))
  if (!next) return { kind: 'idle' as const }
  // A second vacancy does not restart an already running turn.
  if (plan.offer) return { kind: 'pending' as const }
  return { kind: 'ask' as const, next }
}

// The offer and the cutoff already exist. These fields only describe how
// to draw their clock. A shared round and a cutoff before breakfast are
// wall-clock deadlines. Exclusive turns use the squad's local night.
export type TurnClock = { until: number; stop?: number; resume?: number }
export function turnClock(now: number, until: number, timeZone: string, shared: boolean): TurnClock {
  const wall = { until }
  if (shared || until <= now) return wall
  const { day, time } = localTime(now, timeZone)
  const morningDay = time < '08:00' ? day : shift(day, 1)
  if (time >= '08:00' && time < '21:00') return wall
  const resume = possibleStarts({ day: morningDay, time: '08:00', timeZone })[0]
  if (!resume || until <= resume) return wall
  const stop = possibleStarts({ day: shift(morningDay, -1), time: '22:00', timeZone })[0]
  return stop && stop < resume ? { until, stop, resume } : wall
}
export function secondsLeft({ until, stop, resume }: TurnClock, now: number) {
  const rest = stop && resume ? Math.max(0, resume - Math.max(stop, now)) : 0
  return Math.max(0, Math.ceil((until - now - rest) / 1000))
}

// A read-only view for the bench and the organiser. Keep the acceptance
// key exclusively in the viewer's own standby object.
export function benchWatch(m: Game, at: number, me: ID, admin: boolean, timeZone = zone) {
  const plan = m.reserve
  if (!plan || m.score || m.cancelled || (!admin && (!m.waiting.includes(me) || m.slots.includes(me))))
    return
  const cutoff = closes(m)
  const queue = plan.offer?.queue ?? plan.willing
  const order = queue.filter(
    (id) => plan.willing.includes(id) && m.waiting.includes(id) && !m.slots.includes(id),
  )
  const offer = windowFor(m, at, order[0])
  const seat = m.slots.indexOf('')
  const former = seat < 0 ? undefined : m.records.findLast((r) => r.four[seat])?.four[seat]
  const holder = offer && !offer.shared ? offer.id : undefined
  // Do not imply that the next exclusive turn will start after the cutoff.
  const next = holder && offer && offer.until < cutoff ? order[order.indexOf(holder) + 1] : undefined
  return {
    order,
    cutoff,
    former,
    holder,
    next,
    shared: offer?.shared,
    clock: offer ? turnClock(at, offer.until, timeZone, offer.shared) : undefined,
  }
}

export function updateWindows(m: Game, at: number, timeZone = m.timeZone ?? zone) {
  const plan = m.reserve
  if (!plan) return
  const current = plan.offer
  const queue = m.waiting.filter((id) => plan.willing.includes(id))
  plan.willing = queue
  if (at >= closes(m) || !queue.length || !m.slots.includes('')) {
    delete plan.offer
    if (hasFour(m)) delete plan.passed
    return
  }
  const ends = current ? schedule(m, current) : []
  const index = indexAt(ends, at)
  // A missed turn is not a refusal. Preserve it for the open round, but
  // never restart its exclusive time if the next reserve steps aside.
  const elapsed = current?.queue.slice(0, index).filter((id) => queue.includes(id)) ?? []
  const holder = current?.queue[index]
  const active = holder && queue.includes(holder) ? holder : undefined
  const order = [
    ...elapsed,
    ...(active ? [active] : []),
    ...queue.filter((id) => id !== active && !elapsed.includes(id)),
  ]
  const shared = !!current && index === current.queue.length
  let start = at
  const next = order.map((id, i) => {
    if (shared || i < elapsed.length) return at
    start = id === active ? ends[index] : deadline(m, start, timeZone)
    return start
  })
  plan.offer = {
    key: current && (active || shared) ? current.key : uid(),
    at: active && current ? current.at : at,
    queue: order,
    ends: next,
  }
}
export function volunteer(m: Game, me: ID, at: number, willing: boolean, timeZone?: string) {
  requireOK(m.reserve && m.waiting.includes(me) && at < closes(m), 'The reserve list is closed.')
  updateWindows(m, at, timeZone)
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
  updateWindows(m, at, timeZone)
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
