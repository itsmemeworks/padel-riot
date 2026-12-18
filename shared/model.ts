// An ID belongs to a person, never a position in a list.
export type ID = string
export const MAX_PLAYERS = 16
export const REVIEW_HOURS = 12
export const HOUR = 3600_000
export const zone = 'Europe/London'
export type Booking = {
  day: string
  time: string
  minutes: number
  venue: string
  court: string
  link: string
}
export type Player = {
  id: ID
  name: string
  avatar?: number
  photo?: string
  retired?: boolean
  alias?: string
}
export type Score = { sets: [number, number][]; tiebreak: boolean; timed: boolean }
export type SetScore = Score['sets'][number]
export type Review = {
  by: ID
  at: number
  approved: ID[]
  change?: { by: ID; at: number; score: Score; approved: ID[] }
  acceptedAt?: number
}
export type Prediction = { winner: 0 | 1 | 2; sets: [number, number] }
export type PickKind = 'rotation' | 'lottery' | 'manual' | 'shuffle' | 'replacement' | 'import'
export type RecordOfDraw = {
  id: ID
  group: ID
  game: ID
  kind: PickKind
  actor: ID
  at: number
  eligible: ID[]
  four: ID[]
  queue: ID[]
  previous: string
  signature: string
}
export type Game = Booking & {
  id: ID
  by: ID
  starts: number
  answers: Record<ID, boolean>
  // A vacancy is an empty string so a replacement inherits the correct side.
  slots: ID[]
  waiting: ID[]
  rested: ID[]
  paired: boolean
  records: RecordOfDraw[]
  score?: Score
  review?: Review
  predictions: Record<ID, Prediction>
  picked?: ID[]
  reactions: Record<ID, string>
  cup?: ID
  imported?: boolean
  importBatch?: ID
  cancelled?: boolean
  // Count on summary pages. Only an open match downloads its conversation.
  messageCount?: number
  messages?: { id: string; at: number; by: ID; text: string }[]
  seen?: Record<ID, string>
}
export type Cup = {
  id: ID
  title: string
  format: 'mini' | 'full'
  roster: ID[]
  at: number
  closed?: number
  endedEarly?: boolean
}
export type NoticeText = { key: string; values: (string | number | { day: string })[] }
export type Notice = {
  // Older readers and archived notices use the canonical title and body.
  copy?: { title?: NoticeText; body?: NoticeText }
  id: ID
  at: number
  title: string
  body: string
  game?: ID
  audience?: ID[]
  read: ID[]
}
export type Preferences = {
  history: boolean
  chat: boolean
  photos: boolean
  venue: string
  capacity: number
}
export type Group = {
  id: ID
  name: string
  owner: ID
  players: Player[]
  order: ID[]
  settings: Preferences
  games: Game[]
  cups: Cup[]
  notices: Notice[]
  publicKey?: JsonWebKey
}
export type RequestInfo = { id: ID; name: string; code: string; until: number }
export type DeviceInfo = { id: string; label: string; created: number; current: boolean; push: boolean }
export type Space = {
  matches: number
  gameBytes: number
  chatBytes: number
  photoBytes: number
  receiptBytes: number
}
export const archiveSize = (s: Space) => s.gameBytes + s.chatBytes + s.photoBytes + s.receiptBytes
export type Board = {
  space?: Space
  archiveBudget?: number
  latestDraw?: RecordOfDraw
  detail?: ID
  group: Group
  me: ID
  revision: number
  pending: RequestInfo[]
  devices: DeviceInfo[]
  inviteUntil?: number
  handover?: { to: ID; until: number }
  now: number
  vapid?: string
}
export const uid = () => crypto.randomUUID() as string
export const active = (g: Group) => g.players.filter((p) => !p.retired)
export const ids = (g: Group) => active(g).map((p) => p.id)
export const player = (g: Group, id: ID) => g.players.find((p) => p.id === id)
export const name = (g: Group, id: ID) => player(g, id)?.name ?? (id ? 'Former player' : 'Open spot')
export const names = (g: Group, list: ID[], separator = ' & ') =>
  list.map((p) => name(g, p)).join(separator)
export const hasFour = (m: Pick<Game, 'slots'>) => m.slots.length === 4 && m.slots.every(Boolean)
export const available = (g: Group, m: Game) => ids(g).filter((id) => m.answers[id] === true)
export const responded = (g: Group, m: Game) =>
  ids(g).filter((id) => typeof m.answers[id] === 'boolean').length
export const due = (m: Game) => (m.review?.at ?? 0) + REVIEW_HOURS * HOUR
export const confirmed = (m: Game, at = Date.now()) =>
  !!(m.score && !m.cancelled && (!m.review || m.review.acceptedAt || (!m.review.change && due(m) <= at)))
export const history = (g: Group, at = Date.now()) =>
  g.games.filter((m) => confirmed(m, at)).sort((a, b) => b.starts - a.starts)
export const upcoming = (g: Group) =>
  g.games.filter((m) => !m.cancelled && !m.score).sort((a, b) => a.starts - b.starts)
export class RuleError extends Error {}
export function requireOK(condition: unknown, message: string): asserts condition {
  if (!condition) throw new RuleError(message)
}
export const timeLabel = (b: Booking) =>
  b.time +
  ' – ' +
  new Date(Date.parse('2000-01-01T' + b.time + ':00Z') + b.minutes * 60000).toISOString().slice(11, 16)
export const pretty = (s: string, long = false, locale = 'en-GB') =>
  new Date(s + 'T12:00:00Z').toLocaleDateString(locale, {
    timeZone: 'UTC',
    weekday: long ? 'long' : 'short',
    day: 'numeric',
    month: 'short',
  })
export const clockLabel = (t: number, locale = 'en-GB') =>
  new Date(t).toLocaleString(locale, {
    timeZone: zone,
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  })
export function initial(id: ID, title: string, admin: Player, settings: Preferences): Group {
  return {
    id,
    name: title,
    owner: admin.id,
    players: [admin],
    settings,
    order: [admin.id],
    games: [],
    notices: [],
    cups: [],
  }
}
export function booking(id: string, b: Booking, by: ID): Game {
  return {
    ...b,
    id,
    by,
    starts: kickoff(b),
    answers: {},
    slots: [],
    rested: [],
    waiting: [],
    paired: false,
    records: [],
    predictions: {},
    reactions: {},
  }
}
// UK local wall time. Skip the missing spring hour and use the first autumn occurrence.
export function kickoff(b: Pick<Booking, 'day' | 'time'>) {
  const t = Date.parse(b.day + 'T' + b.time + ':00Z')
  for (const guess of [t - HOUR, t]) {
    if (!Number.isFinite(guess)) continue
    const local = localTime(guess)
    if (local.day === b.day && local.time === b.time) return guess
  }
  throw new RuleError('Check the date and time. Some UK clock-change times do not exist.')
}
const dateParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: zone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
export function localTime(ms = Date.now()) {
  const parts = Object.fromEntries(dateParts.formatToParts(ms).map((p) => [p.type, p.value]))
  return {
    day: parts.year + '-' + parts.month + '-' + parts.day,
    time: parts.hour + ':' + parts.minute,
  }
}
export const shift = (day: string, days: number) =>
  new Date(Date.parse(day + 'T12:00:00Z') + days * 86400000).toISOString().slice(0, 10)
export function counts(score: Score) {
  let a = 0,
    b = 0,
    ga = 0,
    gb = 0
  score.sets.forEach(([x, y], i) => {
    if (x > y) a++
    if (y > x) b++
    if (!score.tiebreak || i !== 2) {
      ga += x
      gb += y
    }
  })
  return {
    sets: [a, b],
    games: [ga, gb],
    winner: a === b ? -1 : a > b ? 0 : 1,
  }
}
export function setDone([a, b]: SetScore) {
  const hi = Math.max(a, b),
    lo = Math.min(a, b)
  return (hi === 6 && lo <= 4) || (hi === 7 && (lo === 5 || lo === 6))
}
export function scoreError(s: Score) {
  if (!s.sets.length || s.sets.length > 3) return 'Add one to three sets.'
  for (let i = 0; i < s.sets.length; i++) {
    const [a, b] = s.sets[i],
      hi = Math.max(a, b),
      lo = Math.min(a, b)
    if (!Number.isInteger(a) || !Number.isInteger(b) || lo < 0 || hi > 99 || hi === 0)
      return 'Enter both scores for set ' + (i + 1) + '.'
    if (s.tiebreak && i === 2) {
      if (!((hi === 10 && lo <= 8) || (hi > 10 && hi - lo === 2)))
        return 'A match tie-break goes to 10, with a two-point lead.'
    } else if (
      !setDone([a, b]) &&
      !(s.timed && i === s.sets.length - 1 && hi <= 6 && (hi < 6 || lo >= 5))
    ) {
      return 'Check set ' + (i + 1) + '. For an unfinished last set, select Timed finish.'
    }
  }
  if (s.tiebreak && (s.sets.length !== 3 || counts({ ...s, sets: s.sets.slice(0, 2) }).winner !== -1))
    return 'A match tie-break needs one set each first.'
  return ''
}
export const scoreLine = (s: Score) =>
  s.sets.map(([a, b], i) => (s.tiebreak && i === 2 ? '[' + a + '–' + b + ']' : a + '–' + b)).join('  ')
export function linkIsPlaytomic(link: string) {
  try {
    const u = new URL(link)
    return (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      (/(^|\.)playtomic\.(io|com|app)$/.test(u.hostname) ||
        ['playtomic.page.link', 'playtomic.onelink.me'].includes(u.hostname))
    )
  } catch {
    return false
  }
}

// Match identifiers survive tracking parameters and equivalent share URLs.
// Club and booking-directory links can legitimately be reused every week.
export function playtomicKey(raw: string) {
  if (!raw || !linkIsPlaytomic(raw)) return ''
  const url = new URL(raw)
  const ref = url.pathname.match(
    /^\/(?:[a-z][a-z](?:-[a-z][a-z])?\/)?(t|matches|match|bookings|reservations|reserves)\/([A-Za-z0-9_-]{5,128})\/?$/i,
  )
  if (ref) return (ref[1].toLowerCase() === 't' ? 'short/' : 'game/') + ref[2]
  return ''
}
