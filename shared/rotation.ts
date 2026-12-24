import {
  type Group,
  booking,
  type Game,
  type ID,
  type Cup,
  type RecordOfDraw,
  type PickKind,
  active,
  available,
  requireOK,
  confirmed,
  uid,
  hasFour,
} from './model.js'
import { updateWindows, windowFor, pendingSwap } from './standby.js'
import { closerTeams, socialRound } from './draw-options.js'
export const cupLength = (c: Cup) => c.roster.length * (c.format === 'mini' ? 1 : 3)
export const cupQuota = (c: Cup) => (cupLength(c) * 4) / c.roster.length
export function cupGames(g: Pick<Group, 'games'>, c: Cup) {
  return g.games.filter((m) => m.cup === c.id && !m.cancelled)
}
export function currentCup(g: Group, now = Date.now()) {
  // Creating a Cup requires the preceding one to have finished or
  // closed. Voiding a result from a finished season also marks it closed.
  const c = g.cups[0]
  return c && !c.closed && cupGames(g, c).filter((m) => confirmed(m, now)).length < cupLength(c)
    ? c
    : undefined
}
// Only matches a person could take part in affect their run. An absence
// leaves it unchanged. Earlier locked fixtures also reserve a turn so two
// advance bookings cannot accidentally bench the same group in succession.
export type Turn = Pick<Game, 'starts' | 'slots' | 'rested' | 'cancelled' | 'mix' | 'score'>
export function rotation(g: Group, until = Infinity, turns: Turn[] = g.games) {
  const prior = turns
    .filter((m) => m.starts < until && !m.cancelled && hasFour(m))
    .sort((a, b) => a.starts - b.starts)
  return active(g)
    .map((p) => {
      let run = 0,
        played = 0,
        rests = 0,
        last = 0
      for (const m of prior) {
        if (m.slots.includes(p.id)) {
          run++
          played++
        } else if (m.rested.includes(p.id)) {
          run = 0
          rests++
          last = m.starts
        }
      }
      return { id: p.id, run, played, rests, last, seed: g.order.indexOf(p.id) }
    })
    .sort((a, b) => b.run - a.run || a.last - b.last || b.played - a.played || a.seed - b.seed)
}
export const unique = (a: string[]) => new Set(a).size === a.length
export function shuffle<T>(a: T[], rng = secureInt) {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = rng(i + 1)
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
function secureInt(n: number) {
  const limit = 2 ** 32 - (2 ** 32 % n)
  let x
  do {
    x = crypto.getRandomValues(new Uint32Array(1))[0]
  } while (x >= limit)
  return x % n
}
export function pairs(slots: ID[]) {
  const [a, b, c, d] = slots
  return [
    [a, b, c, d],
    [a, c, b, d],
    [a, d, b, c],
  ]
}
export const side = (m: Game, id: string) => (m.slots.indexOf(id) < 2 ? 0 : 1)
export function splits(g: Group, slots: ID[], m?: Game) {
  const games = g.games.filter(
    (x) => x !== m && !x.cancelled && x.paired && hasFour(x) && (!m?.cup || x.cup === m.cup),
  )
  return pairs(slots)
    .map((four) => {
      const times = (a: ID, b: ID) =>
        games.filter((x) => x.slots.includes(a) && x.slots.includes(b) && side(x, a) === side(x, b))
          .length
      return { four, together: times(four[0], four[1]) + times(four[2], four[3]) }
    })
    .sort((a, b) => a.together - b.together)
}
// Each Cup has exactly four places per round. No member can receive
// more than their equal quota. Anyone needing every remaining round is
// mandatory. An infeasible booking can be played as a friendly instead.
export function lineup(
  g: Group,
  m: Game,
  random = false,
  friendly = false,
  now = Date.now(),
  rng = secureInt,
  turns?: Turn[],
) {
  const present = available(g, m)
  requireOK(present.length >= 4, 'Four people need to say they can play first.')
  const priority = rotation(g, m.starts, turns)
    .filter((p) => present.includes(p.id))
    .map((p) => p.id)
    .reverse()
  let order = random ? shuffle(priority, rng) : priority
  const c = friendly ? undefined : currentCup(g, now)
  let cup: ID | undefined,
    reason = ''
  if (c && m.starts >= c.at) {
    const played = cupGames(g, c).filter((x) => x.id !== m.id)
    const left = cupLength(c) - played.length
    const rem = (id: ID) => cupQuota(c) - played.filter((x) => x.slots.includes(id)).length
    const must = c.roster.filter((i) => rem(i) === left)
    const ok = order.filter((i) => c.roster.includes(i) && rem(i) > 0)
    if (left > 0 && must.every((id) => ok.includes(id)) && ok.length >= 4) {
      const byQuota = (a: ID, b: ID) =>
        random ? Number(must.includes(b)) - Number(must.includes(a)) : rem(b) - rem(a)
      const sorted = ok.sort(byQuota)
      order = [...sorted, ...order.filter((p) => !ok.includes(p))]
      cup = c.id
    } else
      reason =
        left > 0
          ? 'This four would make equal Cup appearances impossible.'
          : 'All Cup places are already reserved.'
  }
  return { four: order.slice(0, 4), queue: order.slice(4), cup, reason, eligible: present }
}
export function audit(g: Group, m: Game, kind: PickKind, actor: ID, at: number) {
  const last = m.records.at(-1)
  const draw: RecordOfDraw = {
    id: uid(),
    group: g.id,
    game: m.id,
    kind,
    actor,
    at,
    eligible: available(g, m),
    four: [...m.slots],
    queue: [...m.waiting],
    previous: last?.signature || last?.id || '',
    signature: '',
  }
  m.records.push(draw)
  return draw
}
function lockCourts(
  g: Group,
  m: Game,
  me: ID,
  at: number,
  mode: 'rotation' | 'lottery' | 'manual',
  four: ID[],
  queue: ID[],
) {
  const peer = booking(
    uid(),
    {
      day: m.day,
      time: m.time,
      timeZone: m.timeZone,
      later: m.later,
      venue: m.venue,
      court: m.secondCourt!,
      minutes: m.minutes,
      link: '',
    },
    m.by,
  )
  peer.answers = { ...m.answers }
  peer.session = { other: m.id, label: m.court, lead: false }
  m.session = { other: peer.id, label: peer.court, lead: true }
  delete m.secondCourt
  g.games.push(peer)
  m.slots = four
  peer.slots = queue.slice(0, 4)
  m.waiting = queue.slice(4)
  peer.waiting = [...m.waiting]
  m.rested = [...m.waiting]
  if (mode === 'manual') m.paired = peer.paired = true
  const draw = audit(g, m, mode, me, at)
  const other = audit(g, peer, mode, me, at)
  draw.companion = { id: peer.id, four: [...peer.slots] }
  other.companion = { id: m.id, four: [...m.slots] }
  return draw
}

// A missed check-in isn't an opportunity to reroll a locked draw. Recording
// the actual pairs leaves the original replies and Cup schedule untouched.
export function needsLineup(g: Group, m: Game, at: number) {
  // A previously locked booking may have a genuine hole after a dropout.
  // Only allow the organiser to fill it once normal replies have closed.
  if (m.slots.length === 4) return m.starts <= at && !m.cancelled && !m.score && !hasFour(m)
  return (
    m.starts <= at &&
    !m.cancelled &&
    !m.score &&
    !m.slots.length &&
    !m.records.length &&
    !m.cup &&
    !m.session &&
    available(g, m).length < (m.secondCourt ? 8 : 4)
  )
}
export function recordLineup(g: Group, m: Game, me: ID, at: number, slots: ID[]) {
  requireOK(needsLineup(g, m, at), 'Someone made a change. Check the updated details and try again.')
  const eligible = new Set(active(g).map((p) => p.id))
  requireOK(
    slots.length === (m.secondCourt ? 8 : 4) && unique(slots) && slots.every((id) => eligible.has(id)),
    'Choose a different player for each place.',
  )
  if (m.slots.length) {
    const peer = companion(g, m)
    requireOK(
      m.slots.every((id, i) => !id || (m.paired ? slots[i] === id : slots.includes(id))),
      'Someone made a change. Check the updated details and try again.',
    )
    requireOK(
      !peer?.slots.some((id) => slots.includes(id)),
      'A player is already in another match at this time.',
    )
    requireOK(validCupSlots(g, m, slots), 'This four would make equal Cup appearances impossible.')
    m.slots = [...slots]
    m.paired = true
    m.waiting = m.waiting.filter((id) => !slots.includes(id))
    m.rested = m.rested.filter((id) => !slots.includes(id))
    if (peer) shareQueue(m, peer)
    m.predictions = {}
    if (!m.swap?.confirmedBy) delete m.swap
    delete m.reserve
    return audit(g, m, 'replacement', me, at)
  }
  if (m.secondCourt) return lockCourts(g, m, me, at, 'manual', slots.slice(0, 4), slots.slice(4))
  m.slots = [...slots]
  m.paired = true
  return audit(g, m, 'manual', me, at)
}
export function lock(
  g: Group,
  m: Game,
  me: ID,
  at: number,
  mode: 'rotation' | 'lottery' | 'mix',
  friendly = false,
  turns?: Turn[],
) {
  requireOK(!m.slots.length, 'The four are already locked. Replay the pick instead.')
  const { four, queue, cup, reason } = lineup(g, m, mode === 'lottery', friendly, at, undefined, turns)
  requireOK(!reason, reason + ' Choose a friendly.')
  if (m.secondCourt) {
    requireOK(!cup && mode !== 'mix', 'Two courts are for friendlies only.')
    requireOK(queue.length >= 4, 'Eight players need to be in for two courts.')
    return lockCourts(g, m, me, at, mode, four, queue)
  }
  if (mode === 'mix') {
    requireOK(!cup, 'Switch off the Cup to use the social rotation.')
    const selected = socialRound([...four, ...queue], turns ?? g.games)
    m.slots = selected.four
    m.waiting = selected.queue
    m.rested = [...m.waiting]
    m.mix = selected.mix
    m.paired = true
    const draw = audit(g, m, mode, me, at)
    draw.mix = structuredClone(m.mix)
    return draw
  }
  m.slots = four
  m.waiting = queue
  m.rested = [...queue]
  m.cup = cup
  return audit(g, m, mode, me, at)
}
export function assign(
  g: Group,
  m: Game,
  me: ID,
  at: number,
  partner?: ID,
  mode?: 'closer',
  turns?: Turn[],
) {
  requireOK(hasFour(m), 'Lock the four first.')
  requireOK(!m.paired, 'Teams are locked. Replay the draw instead.')
  const options = pairs(m.slots)
  if (mode === 'closer') {
    requireOK(!partner, 'Choose just one pairing mode.')
    const earlier = turns ?? g.games.filter((x) => confirmed(x, at))
    const chosen = closerTeams(
      options,
      earlier.filter((x) => x.starts < Math.min(m.starts, at)),
    )
    m.slots = chosen.four
    m.paired = true
    const draw = audit(g, m, mode, me, at)
    draw.basis = chosen.basis
    return draw
  }
  const pick = partner ? options.find((o) => o[1] === partner) : options[secureInt(3)]
  requireOK(pick, 'Choose a valid partner.')
  m.slots = pick
  m.paired = true
  return audit(g, m, partner ? 'manual' : 'shuffle', me, at)
}
export function companion(g: Group, m: Game) {
  return m.session
    ? g.games.find((x) => x.id === m.session!.other && x.session?.other === m.id && !x.cancelled)
    : undefined
}
// Two courts have one RSVP and one queue. Keep the single sit-out credit
// on a full court, even if the original court loses a player or closes.
function shareQueue(m: Game, peer: Game) {
  const resting = [...new Set([...m.rested, ...peer.rested])].filter((id) => m.waiting.includes(id))
  peer.answers = { ...m.answers }
  peer.waiting = [...m.waiting]
  const first = hasFour(m) && (m.session?.lead || !hasFour(peer))
  m.rested = first ? resting : []
  peer.rested = first ? [] : resting
  if (peer.swap && !peer.swap.confirmedBy && !peer.waiting.includes(peer.swap.to)) delete peer.swap
  requireOK(
    unique([...m.slots, ...peer.slots, ...m.waiting].filter(Boolean)),
    'Someone made a change. Check the updated details and try again.',
  )
}
export function respond(g: Group, m: Game, me: ID, at: number, yes: boolean) {
  const peer = companion(g, m)
  if (!peer) return respondOnCourt(g, m, me, at, yes)
  // A player can reply from either page. A late joiner fills a vacancy
  // before being put on standby. Only that court loses its predictions.
  const target =
    peer.slots.includes(me) || (!m.slots.includes(me) && hasFour(m) && !hasFour(peer)) ? peer : m
  if (target.score) return
  requireOK(at < target.starts || !target.paired || !yes, 'This match has already started.')
  const draw = respondOnCourt(g, target, me, at, yes)
  shareQueue(target, target === m ? peer : m)
  return draw
}
function respondOnCourt(g: Group, m: Game, me: ID, at: number, yes: boolean) {
  requireOK(m.answers[me] !== yes, 'Your reply is already saved.')
  const was = m.slots.indexOf(me)
  m.answers[me] = yes
  if (!m.slots.length) return
  if (!yes) {
    m.waiting = m.waiting.filter((i) => i !== me)
    m.rested = m.rested.filter((i) => i !== me)
    if (was !== -1) m.slots[was] = ''
  } else if (was === -1 && !m.waiting.includes(me)) m.waiting.push(me)
  if (was === -1 && hasFour(m)) {
    updateWindows(m, at, g.settings.timeZone)
    return
  }
  // Promote in locked order. A player returning after withdrawing goes
  // to the back of the queue. Existing partnerships cannot be rerolled.
  if (m.reserve) updateWindows(m, at, g.settings.timeZone)
  while (!m.reserve && m.slots.includes('') && m.waiting.length) {
    const step = m.waiting.shift()!
    m.slots[m.slots.indexOf('')] = step
    m.rested = m.rested.filter((i) => i !== step)
  }
  if (was === -1 && !m.slots.includes(me)) return
  m.predictions = {}
  if (!m.swap?.confirmedBy) delete m.swap
  if (m.cup && !validCupSlots(g, m, m.slots)) m.cup = undefined
  return audit(g, m, 'replacement', me, at)
}
export function validCupSlots(g: Group, m: Game, slots: ID[]) {
  if (m.cup) {
    const c = g.cups.find((s) => s.id === m.cup)
    if (!c) return false
    const others = cupGames(g, c).filter((x) => x.id !== m.id)
    const left = cupLength(c) - others.length - 1
    if (
      slots.some((i) => i && !c.roster.includes(i)) ||
      c.roster.some((i) => {
        const r =
          cupQuota(c) - others.filter((x) => x.slots.includes(i)).length - Number(slots.includes(i))
        return r < 0 || r > left + slots.filter((x) => !x).length
      })
    )
      return false
  }
  return true
}
function fillSeat(g: Group, m: Game, seat: number, to: ID, actor: ID, at: number) {
  const next = [...m.slots]
  next[seat] = to
  requireOK(
    m.waiting.includes(to) && m.answers[to] && unique(next.filter(Boolean)),
    'Choose a reserve who said yes.',
  )
  requireOK(validCupSlots(g, m, next), 'This four would make equal Cup appearances impossible.')
  const from = m.slots[seat]
  if (from) m.answers[from] = false
  m.slots = next
  m.waiting = m.waiting.filter((id) => id !== to)
  m.rested = m.rested.filter((id) => id !== to)
  m.predictions = {}
  updateWindows(m, at, g.settings.timeZone)
  return audit(g, m, 'replacement', actor, at)
}
export function acceptOffer(g: Group, m: Game, me: ID, at: number, offer: ID) {
  const open = windowFor(m, at, me)
  requireOK(open?.id === me && open.key === offer, 'Your reserve window has closed.')
  return fillSeat(g, m, m.slots.indexOf(''), me, me, at)
}
export function confirmSwap(g: Group, m: Game, me: ID, at: number, request: ID, accept: boolean) {
  const s = pendingSwap(m, at)
  requireOK(s && s.id === request, 'A substitution is unavailable.')
  if (!accept) {
    requireOK(
      s.by === me || s.to === me || g.owner === me || m.slots.includes(me),
      'Ask another player on court or the organiser.',
    )
    delete m.swap
    return
  }
  requireOK(
    s.to === me && me !== s.by && (!m.slots[s.seat] || m.slots[s.seat] === s.from),
    'Only the named reserve can confirm.',
  )
  const draw = fillSeat(g, m, s.seat, s.to, s.by, at)
  const peer = companion(g, m)
  if (peer) shareQueue(m, peer)
  s.confirmedBy = me
  draw.swap = { ...s }
  return draw
}
export function proofData(r: RecordOfDraw) {
  return new TextEncoder().encode(
    JSON.stringify([
      1,
      r.group,
      r.game,
      r.id,
      r.kind,
      r.actor,
      r.at,
      r.eligible,
      r.four,
      r.queue,
      r.previous,
      ...(r.companion ? [['court', r.companion.id, r.companion.four]] : []),
      ...(r.swap
        ? [
            [
              'swap',
              r.swap.id,
              r.swap.from,
              r.swap.to,
              r.swap.seat,
              r.swap.by,
              r.swap.at,
              r.swap.reason,
              r.swap.confirmedBy,
            ],
          ]
        : []),
      ...(r.mix ? [['mix', r.mix.serial, r.mix.roster]] : []),
      ...(r.basis ? [['closer', r.basis.samples, r.basis.together, r.basis.variety]] : []),
    ]),
  )
}
export async function verifyRecords(records: RecordOfDraw[], jwk: JsonWebKey) {
  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    )
    let previous = ''
    for (const r of records) {
      if (
        previous !== r.previous ||
        !r.signature ||
        !(await crypto.subtle.verify(
          { name: 'ECDSA', hash: 'SHA-256' },
          key,
          Uint8Array.from(atob(r.signature), (c) => c.charCodeAt(0)),
          proofData(r),
        ))
      )
        return false
      previous = r.signature
    }
    return !!records.length
  } catch {
    return false
  }
}
