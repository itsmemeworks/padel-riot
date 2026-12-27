import type { Style } from './identity.js'
import { type CourtTime, possibleStarts, zone } from './time.js'
export * from './time.js'
// An ID belongs to a person, never a position in a list.
export type ID = string
export const MAX_PLAYERS = 16
export const REVIEW_HOURS = 12
export const HOUR = 3600_000
export const CHAMPION_WINDOW = 7 * 24 * HOUR
export type Booking = CourtTime & {
  minutes: number
  venue: string
  court: string
  link: string
}
export type Concern = {
  id: ID
  from: ID
  player: ID
  at: number
  kind: 'message' | 'profile' | 'photo'
  game?: ID
  post?: ID
}
export type Player = {
  blocked?: ID[]
  muteChat?: boolean
  // Private high-water mark for the player's confirmed-result catch-up.
  caughtUpTo?: number
  limited?: boolean
  id: ID
  name: string
  courtName?: string
  confirmCourtName?: boolean
  avatar?: number
  colour?: number
  photo?: string
  chosePhoto?: boolean
  retired?: boolean
  pin?: string
  alias?: string
  // The original catchphrase remains the short public caption for older clients.
  phrases?: string[]
}
export type Score = { sets: [number, number][]; tiebreak: boolean; timed: boolean }
export type SetScore = Score['sets'][number]
export type Review = {
  by: ID
  at: number
  approved: ID[]
  change?: { by: ID; at: number; score: Score; approved: ID[] }
  acceptedAt?: number
  settledByOrganiser?: true
  ruling?: CupDecision
  // Storage only. Never return the list of people who have not opened the result.
  reveal?: ID[]
}
export type Prediction = { winner: 0 | 1 | 2; sets: [number, number] }
export type PickKind =
  | 'rotation'
  | 'lottery'
  | 'manual'
  | 'shuffle'
  | 'replacement'
  | 'import'
  | 'mix'
  | 'closer'
export type SocialRound = { roster: ID[]; serial: number }
export type DrawBasis = { samples: number[]; together: number[]; variety: boolean }
export type ReservePlan = {
  cutoff: number
  willing: ID[]
  passed?: ID[]
  offer?: { key: ID; at: number; queue: ID[]; ends?: number[] }
}
export type Substitution = {
  id: ID
  by: ID
  at: number
  from: ID
  to: ID
  seat: number
  reason: 'absent' | 'injury' | 'delay'
  confirmedBy?: ID
}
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
  mix?: SocialRound
  basis?: DrawBasis
  swap?: Substitution
  companion?: { id: ID; four: ID[] }
}
// A paged board can identify the reveal without sending the participants,
// proofs or history of an unopened draw. Only full records support replay.
export type DrawPreview = Pick<RecordOfDraw, 'id' | 'group' | 'game' | 'kind' | 'at' | 'actor'> & {
  companion?: { id: ID }
}
// Quotes reference another entry in this same bounded thread. Never retain a
// second copy of a player's text or photo. An empty id means unavailable.
export type ChatPost = {
  excuse?: true
  id: ID
  at: number
  by: ID
  text: string
  replyTo?: ID
  reactions?: Record<ID, string>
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
  secondCourt?: string
  session?: { other: ID; label: string; lead: boolean }
  reserve?: ReservePlan
  swap?: Substitution
  paired: boolean
  records: RecordOfDraw[]
  // Present on upcoming compact lineups. A null value rules out a reveal.
  drawPreview?: DrawPreview | null
  mix?: SocialRound
  score?: Score
  review?: Review
  predictions: Record<ID, Prediction>
  picked?: ID[]
  reactions: Record<ID, string>
  cup?: ID
  imported?: boolean
  importBatch?: ID
  cancelled?: boolean
  cancelledBy?: ID
  // Count on summary pages. Only an open match downloads its conversation.
  messageCount?: number
  messages?: ChatPost[]
  seen?: Record<ID, string>
  // Server-only read boundary after the actual post has been erased.
  seenFloor?: Record<ID, string>
}
// Keep the reason for a changed table with the season, even when a void
// releases the fixture and it disappears from match history.
export type CupDecision = {
  game: ID
  day: string
  at: number
  by: ID
  before: string
  challenge?: string
  after?: string
}
export type Cup = {
  /** When every result will be official. Pending deadlines stay on the server. */
  finale?: { game: ID; at: number; winners: ID[]; announced?: true; superseded?: true }
  decisions?: CupDecision[]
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
  welcome?: boolean
  report?: ID
  skip?: ID
  replies?: boolean
  // Older readers and archived notices use the canonical title and body.
  copy?: { title?: NoticeText; body?: NoticeText }
  id: ID
  at: number
  title: string
  body: string
  cup?: ID
  game?: ID
  windowId?: ID
  chatBy?: ID
  audience?: ID[]
  read: ID[]
}
export type Preferences = {
  timeZone?: string
  history: boolean
  chat: boolean
  photos: boolean
  venue: string
  // Zero denotes a Cloud roster that grows with approved requests.
  capacity: number
}
export type Poll = Booking & { id: ID; by: ID; starts: number; votes: Record<ID, boolean> }
export type AvailabilityPoll = {
  id: ID
  by: ID
  from: string
  to: string
  timeZone: string
  // No key means no reply. An empty list means none of the times work.
  votes: Record<ID, string[]>
  ready?: boolean
}
export type Group = {
  // Viewer-only match IDs, outside the result data used for stats and exports.
  pendingResults?: ID[]
  concerns?: Concern[]
  polls?: Poll[]
  windows?: AvailabilityPoll[]
  retainDays?: 90 | 365
  id: ID
  name: string
  owner: ID
  players: Player[]
  order: ID[]
  settings: Preferences
  style?: Style
  styleAt?: number
  audio?: string[]
  games: Game[]
  cups: Cup[]
  notices: Notice[]
  publicKey?: JsonWebKey
}
export type RequestInfo = {
  id: ID
  /** Initial for the front of the queue. Re-evaluate on every refresh. */
  colour?: number
  avatarRGB?: number
  noticeId?: ID
  name: string
  courtName?: string
  confirmCourtName?: boolean
  code: string
  until: number
  hasPhoto?: boolean
}
export type DeviceInfo = { id: string; label: string; created: number; current: boolean; push: boolean }
export type Space = {
  matches: number
  gameBytes: number
  chatBytes: number
  photoBytes: number
  styleBytes?: number
  receiptBytes: number
}
export const archiveSize = (s: Space) =>
  s.gameBytes + s.chatBytes + s.photoBytes + s.receiptBytes + (s.styleBytes ?? 0)
export type Passes = { mine: boolean; ready: Record<ID, number> }
export type Board = {
  // Older hosts reject unknown action fields. Only send a profile comparison
  // to a host that advertises it on this authenticated board.
  profileCheck?: true
  // Profile totals by player and period. Never send the archived replies.
  away?: Record<ID, Record<string, number>>
  // Requested only by Wrapped. Never part of a squad header or share card.
  excuses?: { game: ID; by: ID; at: number; text: string; reactions: number }[]
  hasBackup?: boolean
  recoveryReminder?: ID
  /** Current player only. Absent outside a free period. */
  freeThrough?: number
  /** An expired free period, when known, for this player only. */
  freeEnded?: number
  passes?: Passes
  usageSharing?: boolean
  space?: Space
  archiveBudget?: number
  host?: import('./release.js').Release
  latestDraw?: RecordOfDraw
  detail?: ID
  group: Group
  me: ID
  revision: number
  pending: RequestInfo[]
  devices: DeviceInfo[]
  inviteUntil?: number
  reconnectUntil?: Record<ID, number>
  handover?: { to: ID; until: number }
  now: number
  vapid?: string
}
export const uid = () => crypto.randomUUID() as string
export const active = (g: Group) => g.players.filter((p) => !p.retired)
export const ids = (g: Group) => active(g).map((p) => p.id)
export const player = (g: Group, id: ID) => g.players.find((p) => p.id === id)
export const fullName = (g: Group, id: ID) => player(g, id)?.name ?? (id ? 'Former player' : 'Open spot')
export const shortName = (p: Pick<Player, 'courtName' | 'name'>) => p.courtName ?? p.name
export const name = (g: Group, id: ID) => {
  const person = player(g, id)
  return person ? shortName(person) : fullName(g, id)
}
export const names = (g: Group, list: ID[], separator = ' & ') =>
  list.map((p) => name(g, p)).join(separator)
export const hasFour = (m: Pick<Game, 'slots'>) => m.slots.length === 4 && m.slots.every(Boolean)
// A later manual pairing or substitution supersedes the original selection.
// Watch receipts are scoped to a player on their own device.
export function drawPreview(m: Game, last = m.records.at(-1)): DrawPreview | null {
  if (
    !last ||
    !hasFour(m) ||
    !m.slots.every((id, i) => id === last.four[i]) ||
    (m.paired
      ? !['shuffle', 'closer', 'mix'].includes(last.kind)
      : !last.queue.length || !['rotation', 'lottery'].includes(last.kind))
  )
    return null
  const { id, group, game, kind, at, actor, companion } = last
  return { id, group, game, kind, at, actor, ...(companion ? { companion: { id: companion.id } } : {}) }
}

export const available = (g: Group, m: Game) => ids(g).filter((id) => m.answers[id] === true)
export const responded = (g: Group, m: Game) =>
  ids(g).filter((id) => typeof m.answers[id] === 'boolean').length
export const due = (m: Game) => (m.review?.at ?? 0) + REVIEW_HOURS * HOUR
export const resultTime = (m: Game) => m.review?.acceptedAt ?? due(m)
export const confirmed = (m: Game, at = Date.now()) =>
  !!(m.score && !m.cancelled && (!m.review || m.review.acceptedAt || (!m.review.change && due(m) <= at)))
export const history = (g: Group, at = Date.now()) =>
  g.games.filter((m) => confirmed(m, at)).sort((a, b) => b.starts - a.starts)
// A new season can be opened before its first booking.
export const latestTitle = (g: Group, at: number) =>
  g.cups.find((c) => c.finale && c.finale.at <= at && !c.endedEarly)

export const upcoming = (g: Group) =>
  g.games.filter((m) => !m.cancelled && !m.score).sort((a, b) => a.starts - b.starts)
export class RuleError extends Error {}
export function requireOK(condition: unknown, message: string): asserts condition {
  if (!condition) throw new RuleError(message)
}
export const pretty = (s: string, long = false, locale = 'en-GB') =>
  new Date(s + 'T12:00:00Z').toLocaleDateString(locale, {
    timeZone: 'UTC',
    weekday: long ? 'long' : 'short',
    day: 'numeric',
    month: 'short',
  })
export const clockLabel = (t: number, locale = 'en-GB', timeZone = zone) =>
  new Date(t).toLocaleString(locale, {
    timeZone,
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  })
export function initial(id: ID, title: string, admin: Player, settings: Preferences): Group {
  return {
    id,
    name: title,
    owner: admin.id,
    players: [{ ...admin, colour: 0 }],
    settings: { ...settings, timeZone: settings.timeZone ?? zone },
    order: [admin.id],
    games: [],
    notices: [],
    cups: [],
  }
}
export function booking(id: string, b: Booking, by: ID): Game {
  return {
    ...courtBooking(b),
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
export function kickoff(b: CourtTime) {
  const at = possibleStarts(b)[b.later ? 1 : 0]
  requireOK(at !== undefined, 'Check the date and time. This time may not exist after a clock change.')
  return at
}
export function courtBooking(b: Booking, timeZone = zone): Booking {
  return { ...b, timeZone: b.timeZone ?? timeZone }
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
// Narrative lines use the winner's side first. The recorded score, set
// review and spreadsheet keep the same side order as the original draw.
export function winnerFirst(s: Score): Score {
  return counts(s).winner === 1 ? { ...s, sets: s.sets.map(([a, b]) => [b, a]) } : s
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
