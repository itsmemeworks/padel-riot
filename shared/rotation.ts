import {
  type Group,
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
export const cupLength = (c: Cup) => c.roster.length * (c.format === 'mini' ? 1 : 3)
export const cupQuota = (c: Cup) => (cupLength(c) * 4) / c.roster.length
export function cupGames(g: Group, c: Cup) {
  return g.games.filter((m) => m.cup === c.id && !m.cancelled)
}
export function currentCup(g: Group, now = Date.now()) {
  // Creating a Cup requires the preceding one to have finished or
  // closed. Confirmed Cup results cannot be removed or reopened.
  const c = g.cups[0]
  return c && !c.closed && cupGames(g, c).filter((m) => confirmed(m, now)).length < cupLength(c)
    ? c
    : undefined
}
// Only matches a person could take part in affect their run. An absence
// leaves it unchanged. Earlier locked fixtures also reserve a turn so two
// advance bookings cannot accidentally bench the same group in succession.
export type Turn = Pick<Game, 'starts' | 'slots' | 'rested' | 'cancelled'>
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
export function lock(
  g: Group,
  m: Game,
  me: ID,
  at: number,
  mode: 'rotation' | 'lottery',
  friendly = false,
  turns?: Turn[],
) {
  requireOK(!m.slots.length, 'The four are already locked. Replay the pick instead.')
  const { four, queue, cup, reason } = lineup(g, m, mode === 'lottery', friendly, at, undefined, turns)
  requireOK(!reason, reason + ' Choose a friendly.')
  m.slots = four
  m.waiting = queue
  m.rested = [...queue]
  m.cup = cup
  return audit(g, m, mode, me, at)
}
export function assign(g: Group, m: Game, me: ID, at: number, partner?: ID) {
  requireOK(hasFour(m), 'Lock the four first.')
  requireOK(!m.paired, 'Teams are locked. Replay the draw instead.')
  const options = pairs(m.slots)
  const pick = partner ? options.find((o) => o[1] === partner) : options[secureInt(3)]
  requireOK(pick, 'Choose a valid partner.')
  m.slots = pick
  m.paired = true
  return audit(g, m, partner ? 'manual' : 'shuffle', me, at)
}
export function respond(g: Group, m: Game, me: ID, at: number, yes: boolean) {
  requireOK(m.answers[me] !== yes, 'Your reply is already saved.')
  const was = m.slots.indexOf(me)
  m.answers[me] = yes
  if (!m.slots.length) return
  if (!yes) {
    m.waiting = m.waiting.filter((i) => i !== me)
    m.rested = m.rested.filter((i) => i !== me)
    if (was !== -1) m.slots[was] = ''
  } else if (was === -1 && !m.waiting.includes(me)) m.waiting.push(me)
  if (was === -1 && hasFour(m)) return
  // Promote in locked order. A player returning after withdrawing goes
  // to the back of the queue. Existing partnerships cannot be rerolled.
  while (m.slots.includes('') && m.waiting.length) {
    const step = m.waiting.shift()!
    m.slots[m.slots.indexOf('')] = step
    m.rested = m.rested.filter((i) => i !== step)
  }
  if (was === -1 && !m.slots.includes(me)) return
  m.predictions = {}
  if (m.cup) {
    const c = g.cups.find((s) => s.id === m.cup)!
    const others = cupGames(g, c).filter((x) => x.id !== m.id)
    const left = cupLength(c) - others.length - 1
    if (
      m.slots.some((i) => i && !c.roster.includes(i)) ||
      c.roster.some((i) => {
        const r =
          cupQuota(c) - others.filter((x) => x.slots.includes(i)).length - Number(m.slots.includes(i))
        return r < 0 || r > left + (hasFour(m) ? 0 : 1)
      })
    )
      m.cup = undefined
  }
  return audit(g, m, 'replacement', me, at)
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
