import { assignColours } from '../shared/avatars.js'
import {
  type Group,
  type Board,
  type Game,
  type Space,
  type RecordOfDraw,
  requireOK,
  archiveSize,
  confirmed,
  hasFour,
  drawPreview,
  due,
  kickoff,
  localTime,
  courtBooking,
  playtomicKey,
} from '../shared/model.js'
import { periodGames, type Period } from '../shared/stats.js'
import { rosterAttendance } from '../shared/season.js'
import { editedBooking } from '../shared/play.js'
import type { Turn } from '../shared/rotation.js'
import type { Action } from '../shared/schema.js'
import type { Reply } from '../shared/protocol.js'
import { changes, PAGE, type StoredGame, type Cursor, type Store } from './store.js'

export type Archive = {
  space: Space
  socialAt?: number
  allowance?: number
  sweptAt?: number
  photosAt: number
  clearedAt: number
  latestDraw?: RecordOfDraw
}
type Room = { group: Group; archive?: Archive }
export const emptyArchive = (): Archive => ({
  space: { matches: 0, gameBytes: 0, chatBytes: 0, photoBytes: 0, receiptBytes: 0 },
  photosAt: 0,
  clearedAt: 0,
})

// Format 1 kept the entire club under "group". A pre-upgrade writer
// doesn't recognise "club", so it cannot overwrite a migrated history.
export function encode<T extends Room>(s: T) {
  const { group, ...rest } = s
  const { style: _style, audio: _audio, ...head } = group
  const players = group.players.map(({ photo: _photo, ...p }) => p)
  return JSON.stringify({ ...rest, format: 2, club: { ...head, games: [], players } })
}
export function decode<T extends Room>(raw: string): T {
  const { club, format, ...s } = JSON.parse(raw)
  if (format === 2) {
    if (!club || !s.archive) throw Error('Invalid squad header')
    assignColours(club.players)
    return { ...s, group: club }
  }
  if (format !== undefined) throw Error('Unknown squad version')
  if (s.group?.players) assignColours(s.group.players)
  return s
}
const enc = new TextEncoder()
const bytes = (s?: string) => (s ? enc.encode(s).length : 0)
const unpack = (row: StoredGame): Game => ({
  ...JSON.parse(row.body),
  records: [],
  messageCount: row.messages,
})
const gameBody = (m: Game) => {
  const {
    messages: _chat,
    seen: _seen,
    seenFloor: _floor,
    records: _records,
    messageCount: _count,
    ...game
  } = m
  return JSON.stringify(game)
}
const chatBody = (m: Game) =>
  m.messages || m.seen || m.seenFloor
    ? JSON.stringify({ messages: m.messages, seen: m.seen, seenFloor: m.seenFloor })
    : undefined
const newest = (a: Game, b: Game) => b.starts - a.starts || a.id.localeCompare(b.id)
const start: Cursor = { rev: 0, game: '' }

async function allMatches(store: Store, id: string) {
  // No chat, images or signatures in historical rules queries. Bound each
  // read, including during imports spanning several years.
  const games: Game[] = []
  let cursor = start
  for (;;) {
    const rows = await store.page(id, cursor, 512)
    for (const row of rows) games.push(unpack(row))
    if (rows.length < 512) break
    cursor = rows.at(-1)!
  }
  return games.sort(newest)
}
export async function loadStyle(store: Store, g: Group) {
  if (!g.styleAt) return
  const row = await store.style(g.id)
  if (row) g.style = JSON.parse(row.body)
}
async function photos(store: Store, g: Group) {
  if (!g.settings.photos) return
  const media = new Map((await store.photos(g.id)).map((p) => [p.player, p.body]))
  for (const p of g.players) p.photo = media.get(p.id)
}
async function attach(store: Store, g: Group, part: 'draws' | 'chats', game?: string) {
  if (part === 'chats' && !g.settings.chat) return
  const byId = new Map(g.games.map((m) => [m.id, m]))
  const rows = await store[part](g.id, game)
  for (const row of rows) {
    const m = byId.get(row.game)
    if (!m) continue
    const body = JSON.parse(row.body)
    if (part === 'draws') m.records.push(body)
    else Object.assign(m, body)
  }
}
// A player can erase their own messages from completed games. Only an
// outstanding booking with them in the line-up needs its signed draw history.
export async function loadDeparture(store: Store, g: Group, id: string) {
  g.games = await allMatches(store, g.id)
  await photos(store, g)
  await attach(store, g, 'chats')
  for (const m of g.games)
    if (!m.score && !m.cancelled && m.answers[id] && m.slots.length)
      await attach(store, g, 'draws', m.id)
}
const isThread = (a: Action) =>
  ['post', 'erase', 'seen', 'reportPost'].includes(a.type) || (a.type === 'react' && !!a.message)
const isDraw = (a: Action) =>
  ['answer', 'lock', 'played', 'pair', 'acceptReserve', 'confirmSwap', 'swap'].includes(a.type)
// No scans of finished seasons for booking, import, score or Cup changes.
// Reuse the normal rules with just the possible conflicts and current Cup.
export async function loadForChange(store: Store, g: Group, a: Action, at: number) {
  if (a.type === 'react' || (a.type === 'prefs' && !a.settings.photos && g.settings.photos))
    await loadStyle(store, g)
  if (
    (a.type === 'profile' && a.photo !== undefined) ||
    a.type === 'starter' ||
    a.type === 'hidePhoto' ||
    a.type === 'restrict' ||
    a.type === 'reportMember' ||
    a.type === 'retire' ||
    (a.type === 'style' && a.kit?.style.starters.length)
  )
    await photos(store, g)
  const game = 'game' in a ? a.game : undefined
  const original = a.type === 'edit' && !a.booking.timeZone ? await store.game(g.id, a.game) : undefined
  const prior = original && unpack(original)
  const bookings =
    a.type === 'history'
      ? a.rows.map((r) => r.booking)
      : a.type === 'book' || a.type === 'edit' || a.type === 'ask'
        ? [a.booking]
        : []
  const season = [
    'cup',
    'closeCup',
    'resolveCup',
    'score',
    'approve',
    'suggest',
    'retire',
    'lock',
    'answer',
    'played',
    'acceptReserve',
    'confirmSwap',
  ].includes(a.type)
    ? g.cups[0]
    : undefined
  const rows = await store.lookup(g.id, {
    game,
    simultaneous: a.type === 'played' || a.type === 'lock' || (a.type === 'answer' && a.yes),
    times: bookings.map((b) =>
      kickoff(a.type === 'edit' ? editedBooking(b, prior) : courtBooking(b, g.settings.timeZone)),
    ),
    sources: bookings.map((b) => playtomicKey(b.link)).filter(Boolean),
    cup: season && !season.closed ? season.id : undefined,
    unresolvedAt: a.type === 'retire' ? at : undefined,
  })
  g.games = rows.map(unpack)
  // An organiser can correct an earlier Cup after a new one has started.
  if (a.type === 'resolveCup') {
    const cup = g.games.find((m) => m.id === a.game)?.cup
    if (cup && cup !== season?.id && g.cups.find((c) => c.id === cup)?.finale) {
      const earlier = await store.lookup(g.id, { cup })
      const present = new Set(g.games.map((m) => m.id))
      for (const row of earlier) {
        const prior = unpack(row)
        if (!present.has(prior.id)) g.games.push(prior)
      }
    }
  }
  // A linked session changes both court summaries in one CAS transaction.
  if ('game' in a && ['answer', 'confirmSwap', 'remove', 'played'].includes(a.type)) {
    const other = g.games.find((m) => m.id === a.game)?.session?.other
    if (other) {
      if (!g.games.some((m) => m.id === other)) {
        const linked = await store.game(g.id, other)
        requireOK(linked, 'This match is no longer available.')
        g.games.push(unpack(linked))
      }
      if (isDraw(a)) await attach(store, g, 'draws', other)
    }
  }
  if (a.type === 'retire') {
    // Only active fixtures can need a signed replacement.
    for (const m of g.games)
      if (!m.score && !m.cancelled && m.answers[a.player] && m.slots.length)
        await attach(store, g, 'draws', m.id)
  } else if ('game' in a) {
    if (isThread(a)) await attach(store, g, 'chats', a.game)
    if (isDraw(a)) await attach(store, g, 'draws', a.game)
  }
  if (a.type === 'pair' && a.mode === 'closer') {
    const target = g.games.find((m) => m.id === a.game)
    if (!target) return
    const past = await store.recentResults(g.id, Math.min(at, target.starts), at)
    return past.map(
      (row) =>
        ({
          starts: row.starts,
          slots: JSON.parse(row.slots),
          score: JSON.parse(row.score),
          rested: [],
        }) as Turn,
    )
  }
  if (a.type !== 'lock') return
  const target = g.games.find((m) => m.id === a.game)
  if (!target) return
  const turns: Turn[] = []
  let key = ''
  for (;;) {
    const batch = await store.turns(
      g.id,
      a.mode === 'mix' ? Number.MAX_SAFE_INTEGER : target.starts,
      key,
      512,
    )
    for (const row of batch)
      turns.push({
        starts: row.starts,
        slots: JSON.parse(row.slots),
        rested: JSON.parse(row.rested),
        mix: row.mix ? JSON.parse(row.mix) : undefined,
      })
    if (batch.length < 512) return turns
    key = batch.at(-1)!.game
  }
}

export function track(s: Room, a?: Action) {
  const g = s.group
  const legacy = !s.archive
  const modified = (m: Game) =>
    legacy ||
    (!!a &&
      (a.type === 'retire' ||
        a.type === 'closeCup' ||
        ('game' in a && (a.game === m.id || m.session?.other === a.game))))
  const initial = new Set(legacy ? [] : g.games.map((m) => m.id))
  const prior = new Map(
    legacy
      ? []
      : g.games
          .filter(modified)
          .map((m) => [m.id, { body: gameBody(m), chat: chatBody(m), draws: m.records.length }]),
  )
  const pictures = new Map(legacy ? [] : g.players.filter((p) => p.photo).map((p) => [p.id, p.photo!]))
  const prefs = { ...g.settings }
  const oldStyle = g.style && JSON.stringify(g.style)
  return (rev: number) => {
    const delta = changes()
    const arc = (s.archive ??= emptyArchive())
    const usage = arc.space
    if (a?.type === 'style') {
      const body = JSON.stringify(g.style)
      const audio = JSON.stringify(g.audio)
      delta.style = g.style ? { body, audio } : null
      usage.styleBytes = bytes(body) + bytes(audio)
      g.styleAt = rev
    } else if (oldStyle && g.style) {
      // Consuming a starter photo must never load or rewrite the sound bank.
      const body = JSON.stringify(g.style)
      if (oldStyle !== body) {
        delta.style = { body }
        usage.styleBytes = (usage.styleBytes ?? 0) + bytes(body) - bytes(oldStyle)
        g.styleAt = rev
      }
    }
    if (a?.type === 'block') {
      arc.photosAt = rev
      arc.socialAt = rev
    }
    if (!g.settings.chat && prefs.chat) {
      delta.clearChat = true
      usage.chatBytes = 0
      arc.clearedAt = rev
    }
    if (!g.settings.photos && prefs.photos) {
      delta.clearPhotos = true
      usage.photoBytes = 0
      arc.photosAt = rev
    } else if (g.settings.photos) {
      for (const p of g.players) {
        const old = pictures.get(p.id)
        if (old === p.photo) continue
        arc.photosAt = rev
        usage.photoBytes += bytes(p.photo) - bytes(old)
        if (p.photo) delta.photos.push([p.id, p.photo])
        else delta.removePhotos.push(p.id)
      }
    }
    for (const m of g.games) {
      const fresh = !initial.has(m.id)
      // A cancellation can remove the link between two courts. Remember
      // which rows were loaded for this edit before applying it.
      if (!fresh && !prior.has(m.id)) continue
      const was = prior.get(m.id)
      const core = gameBody(m)
      const chat = chatBody(m)
      const signed = m.records.slice(was?.draws || 0)
      if (fresh) usage.matches++
      if (core !== was?.body || chat !== was?.chat || signed.length) {
        // A cancelled result remains in the history but releases its
        // calendar slot. A disputed score stays open until all four agree.
        const resolves =
          !m.score || m.review?.change
            ? Number.MAX_SAFE_INTEGER
            : m.review && !m.review.acceptedAt
              ? due(m)
              : null
        delta.matches.push([
          m.id,
          core,
          m.cancelled ? null : m.starts,
          m.cancelled ? null : playtomicKey(m.link) || null,
          m.cancelled ? null : m.cup || null,
          m.cancelled ? null : resolves,
        ])
        usage.gameBytes += bytes(core) - bytes(was?.body)
      }
      if (chat && g.settings.chat && chat !== was?.chat) {
        delta.chats.push([m.id, chat, m.messages?.length ?? 0])
        usage.chatBytes += bytes(chat) - bytes(was?.chat)
      }
      for (const [i, r] of signed.entries()) {
        const body = JSON.stringify(r)
        delta.draws.push([m.id, body, (was?.draws ?? 0) + i])
        usage.receiptBytes += bytes(body)
        if (
          (['lottery', 'shuffle', 'mix', 'closer'].includes(r.kind) ||
            (r.kind === 'rotation' && !!r.queue.length)) &&
          (!arc.latestDraw || arc.latestDraw.at <= r.at)
        )
          arc.latestDraw = r
      }
      if (m.cancelled && arc.latestDraw?.game === m.id) delete arc.latestDraw
    }
    return delta
  }
}

export function archiveBudget(value?: string) {
  if (!value) return undefined
  if (!/^[1-9]\d{0,6}$/.test(value))
    throw Error('RIOT_ARCHIVE_MB must be a positive whole number of MB.')
  return Number(value) * 1_000_000
}
// Read the host's setting only on installations that manage their own disk.
// Older archives may still contain the old allocation. Keep it inert on disk
// so that reading and writing a squad never requires a destructive conversion.
export function allowance(rt: { archiveBudget?: number; publicBeta?: boolean }) {
  return rt.publicBeta ? undefined : rt.archiveBudget
}
// Optional host policy. This is a soft allocation for saved content, not
// a prediction of the underlying disk quota. Never reject a score, review,
// fixture, device or recovery operation on account of this setting.
export function reserveSpace(budget: number | undefined, before: number, space: Space, a: Action) {
  if (
    !budget ||
    (!['profile', 'starter', 'post', 'history', 'style'].includes(a.type) &&
      !(a.type === 'react' && a.message))
  )
    return
  const next = archiveSize(space)
  if (next <= before || next <= budget * 0.9) return
  requireOK(
    false,
    'Space is reserved for matches. Ask your organiser to check Squad storage before adding photos, chat or past results.',
  )
}
export function checkLegacySize(space: Space) {
  requireOK(archiveSize(space) < 3_500_000, 'Reload Padel Riot to use the new match history.')
}
export function incremental(u: URL) {
  return u.searchParams.get('sync') === '2'
}
export type Projection = {
  away?: Board['away']
  sync?: Reply['sync']
  detail?: string
}
// Compute after authenticating a player profile, before dropping replies.
// This is a transient response, not a persisted counter that can drift when
// a score changes, two courts share a session or a result is removed.
function awayTotals(g: Group, at: number, players: string[]) {
  const totals: NonNullable<Board['away']> = Object.fromEntries(players.map((id) => [id, {}]))
  // Replies are independent of match order. A single confirmation pass
  // also keeps the year and rolling windows on the same local day.
  const official = g.games.filter((m) => confirmed(m, at))
  const today = localTime(at, g.settings.timeZone).day
  const years = new Set(official.map((m) => m.day.slice(0, 4)))
  const ranges: Period[] = ['all', 'year', '30', '90', ...(Array.from(years) as Period[])]
  for (const range of ranges) {
    const games = periodGames(official, range, at, today)
    const visits = rosterAttendance(games, players)
    for (const [i, id] of players.entries()) totals[id][range] = visits[i].away
  }
  return totals
}
// Closing a web thread discards its signed records. Preserve the same
// compact reference on focused fixtures so navigation cannot undo the seal.
// This is a read projection only. A match write never persists the preview.
async function previews(store: Store, g: Group, at: number) {
  const pending = new Map<string, Game>()
  for (const m of g.games) {
    if (m.starts <= at || m.cancelled || m.score || !hasFour(m)) continue
    if (m.records.length) m.drawPreview = drawPreview(m)
    else pending.set(m.id, m)
  }
  const ids = [...pending.keys()]
  for (let i = 0; i < ids.length; i += PAGE) {
    for (const row of await store.lastDraws(g.id, ids.slice(i, i + PAGE))) {
      const m = pending.get(row.game)!
      m.drawPreview = row.body ? drawPreview(m, JSON.parse(row.body)) : null
    }
  }
}
// Native clients need the all-time table plus a short page of results.
// Load compact match summaries in bounded SQL batches, without paying for
// a full request/session cycle per web sync page. A single revision check
// in currentView protects the entire read, including the focused thread.
export async function loadForNative(store: Store, g: Group, u: URL, at: number): Promise<Projection> {
  const focus = u.searchParams.get('focus')
  const detail = focus && /^[\da-f-]{36}$/.test(focus) ? focus : undefined
  g.games = await allMatches(store, g.id)
  // Only a signed-in member can reach this read. The mobile projection
  // includes the squad appearance and clip names, never the sound bank.
  await Promise.all([photos(store, g), loadStyle(store, g)])
  if (detail) {
    await Promise.all([attach(store, g, 'draws', detail), attach(store, g, 'chats', detail)])
  }
  if (u.searchParams.get('lens') === '1') await previews(store, g, at)
  const away =
    u.searchParams.get('stats') === '1'
      ? awayTotals(
          g,
          at,
          g.players.map((p) => p.id),
        )
      : undefined
  for (const m of g.games) {
    if (m.id !== detail && confirmed(m, at)) {
      m.answers = {}
      m.waiting = []
      m.reactions = {}
    }
  }
  return { detail, away }
}
// Every page is authorised against the current session. A write moves its
// fixture forward in (revision, id) order. The client merges by id so a
// match updated partway through a long read is included exactly once.
export async function loadView(
  store: Store,
  s: Room,
  u: URL,
  rev: number,
  at: number,
): Promise<Projection> {
  const g = s.group,
    arc = s.archive
  if (!arc) return {}
  if (!incremental(u)) {
    // Compatibility for previously installed clients. Never return an
    // incomplete history to a client which does not know how to page.
    checkLegacySize(arc.space)
    g.games = await allMatches(store, g.id)
    await Promise.all([
      loadStyle(store, g),
      photos(store, g),
      attach(store, g, 'draws'),
      attach(store, g, 'chats'),
    ])
    return {}
  }
  const p = u.searchParams
  const version = Number(p.get('after') || 0)
  const after =
    Number.isSafeInteger(version) && version >= (arc.socialAt ?? 0) && version > 0 && version <= rev
      ? version
      : 0
  const continuation = p.get('cursor')
  const from = continuation?.match(/^(\d+):([\da-f-]{36})$/)
  requireOK(!continuation || from, 'Invalid match page.')
  const cursor = from ? { rev: Number(from[1]), game: from[2] } : { rev: after, game: '\uffff' }
  requireOK(
    cursor.rev >= after && cursor.rev <= rev && Number.isSafeInteger(cursor.rev),
    'Invalid match page.',
  )
  const rows = await store.page(g.id, cursor, PAGE + 1)
  const more = rows.length > PAGE
  if (more) rows.pop()
  const last = rows.at(-1)
  g.games = rows.map(unpack)
  const focus = p.get('focus')
  const includeStyle = !more && (after === 0 || (g.styleAt ?? 0) > after)
  const includePhotos = !more && (after === 0 || arc.photosAt > after)
  const detail = !more && focus && /^[\da-f-]{36}$/.test(focus) ? focus : undefined
  if (!more) {
    if (includeStyle) await loadStyle(store, g)
    if (includePhotos) await photos(store, g)
    if (detail) {
      if (!g.games.some((m) => m.id === detail)) {
        const row = await store.game(g.id, detail)
        if (row) g.games.push(unpack(row))
      }
      await Promise.all([attach(store, g, 'draws', detail), attach(store, g, 'chats', detail)])
    }
    // Kickoff is time-based. Reveal sealed picks even if nobody wrote
    // anything since the previous revision.
    for (const id of p.getAll('reveal').slice(0, 8)) {
      if (!/^[\da-f-]{36}$/.test(id) || g.games.some((m) => m.id === id)) continue
      const row = await store.game(g.id, id)
      if (row) g.games.push(unpack(row))
    }
  }
  await previews(store, g, at)
  const profile = p.get('visits')
  let away: Board['away']
  if (!more && profile && g.players.some((p) => p.id === profile)) {
    const whole = !from && !after ? g.games : await allMatches(store, g.id)
    away = awayTotals({ ...g, games: whole }, at, [profile])
  }
  for (const m of g.games)
    if (confirmed(m, at) && m.id !== detail) {
      m.answers = {}
      m.waiting = []
      m.reactions = {}
    }
  return {
    detail,
    away,
    sync: {
      after,
      photos: includePhotos,
      style: includeStyle,
      resetChat: arc.clearedAt > after,
      count: arc.space.matches,
      cursor: more && last ? { rev: last.rev, game: last.game } : undefined,
    },
  }
}
