import { assignCourts, courtName, courtFeedback, usedCourts, occupied } from '../shared/court-name.js'
import { sameName } from '../shared/identity.js'
import { assignColours, nextColour, playerRGB } from '../shared/avatars.js'
import { z } from 'zod'
import type { PushSubscription } from '@block65/webcrypto-web-push'
import { version, protocol } from '../shared/release.js'
import { releaseCheck } from './release.js'
import { changes, type Store, type Row } from './store.js'
import {
  decode,
  encode,
  emptyArchive,
  checkLegacySize,
  reserveSpace,
  allowance,
  incremental,
  loadForChange,
  loadDeparture,
  loadStyle,
  loadView,
  loadForNative,
  track,
  type Archive,
  type Projection,
} from './archive.js'
import { type Keys, drawOutcome, needsAlert, waitForDaylight, sendPush, validPush } from './push.js'
import {
  initial,
  uid,
  RuleError,
  requireOK,
  active,
  archiveSize,
  HOUR,
  name,
  player,
  localTime,
  validZone,
  type Group,
  type ID,
  type Board,
  type Notice,
  type RequestInfo,
} from '../shared/model.js'
import { proofData, respond as withdraw } from '../shared/rotation.js'
import { visibleExcuse } from '../shared/excuses.js'
import { openWindows, removeFromPolls } from '../shared/windows.js'
import { activeConcerns, safePost } from '../shared/safety.js'
import {
  call,
  blankStyle,
  palettes,
  type Style,
  squadKit,
  assignStarters,
  maxKitBytes,
  jpeg,
  smallFrame,
} from '../shared/identity.js'
import {
  change,
  dropPost,
  notify,
  message,
  filterBoard,
  freeName,
  profileMatches,
} from '../shared/play.js'
import { nickname, createInput, move, id } from '../shared/schema.js'
import { bookingReceipt } from '../shared/import.js'
import { record, prepareCounts, type Sample, type Sender, type Category } from './usage.js'
import { previewTag, recoveryTag, type Reply } from '../shared/protocol.js'

export type NativeSubscription = { platform: 'iOS' | 'Android'; token: string; language?: string }
type Device = {
  id: ID
  label: string
  hash: string
  created: number
  refreshed?: number
  player: ID
  sub?: PushSubscription
  native?: NativeSubscription
}
type ApprovalAlert = { native: NativeSubscription } | { sub: PushSubscription }
type Pending = RequestInfo & {
  session: string
  label: string
  photo?: string
  alias?: string
  alert?: ApprovalAlert
}
type Credential = { hash: string; until: number; player?: ID }
type State = Sample & {
  heldChanges?: { id: ID; due: number }[]
  availabilityBytes?: number
  archive?: Archive
  group: Group
  // Highest revision that could invalidate a pending gameplay decision.
  gameplayRev?: number
  // The last change to the name or preferences edited as one form.
  settingsRev?: number
  devices: Device[]
  requests: Pending[]
  invite?: Credential
  invitePalette?: { at: number; palette: Style['palette'] }
  links?: Record<ID, Credential>
  recovery?: string
  // Identifies this particular reminder only. No part of the private link is echoed on reload.
  recoveryReminder?: ID
  reconnect?: Record<ID, Credential>
  organiserReset?: Credential
  memberKeys?: Record<ID, string>
  notificationKeys?: Keys
  privateKey: JsonWebKey
  handover?: { to: ID; until: number }
}
export type Runtime = {
  store: Store
  archiveBudget?: number
  releaseLookup?: typeof fetch
  gzip?: boolean
  operator?: boolean
  publicBeta?: boolean
  reportUsage?: Sender
  originKeys?: () => Promise<Keys>
  nativePlatform?: NativeSubscription['platform']
  renderNative?: (board: Board) => Response | Promise<Response>
  alerts?: {
    available: (platform: NativeSubscription['platform']) => boolean
    send: (
      subscription: NativeSubscription,
      notice: Notice,
      group: string,
      receipt?: (status: number, category: string) => void,
    ) => Promise<boolean>
  }
  // Only present for a paid Cloud service. It gates a new result, never the organiser.
  covered?: (squad: string, players: string[], refresh?: boolean) => Promise<Set<string>>
  setupHash?: string
  singleInstall?: boolean
  ip?: string
  secure?: boolean
  origin?: string
  identity?: string
  keys?: Keys
  defer?: (p: Promise<unknown>) => void
  now?: () => number
}
const uuid = z.string().uuid()
const token = z.string().regex(/^[a-zA-Z0-9_-]{43}$/)
const base = { group: uuid }
const keepThreads = (g: Group, at: number) =>
  activeConcerns(g, at).flatMap((c) => (c.game ? [c.game] : []))
const browserSubscription = z.object({
  endpoint: z.string().max(1500).refine(validPush),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    auth: z.string().regex(/^[\w-]{22}={0,2}$/),
    p256dh: z.string().regex(/^[\w-]{87}=?$/),
  }),
})
const nativeToken = z.string().max(1024)
function nativeRecipient(rt: Runtime, token: string, language?: string): NativeSubscription {
  const platform = rt.nativePlatform
  requireOK(
    rt.publicBeta && platform && rt.alerts?.available(platform),
    'Native notifications are unavailable on this host.',
  )
  requireOK(
    platform === 'iOS' ? /^[0-9a-f]{64,200}$/.test(token) : /^[a-zA-Z0-9_-]{22}$/.test(token),
    'Choose a valid notification device.',
  )
  return { platform, token, language }
}
const input = z.discriminatedUnion('op', [
  z
    .object({
      op: z.literal('approvalAlert'),
      ...base,
      delivery: z
        .union([
          z.object({ subscription: browserSubscription }).strict(),
          z
            .object({
              token: nativeToken,
              language: z.enum(['en', 'es', 'it', 'fr', 'pt', 'nl', 'de', 'sv', 'da', 'fi']).optional(),
            })
            .strict(),
        ])
        .nullable(),
    })
    .strict(),
  z
    .object({
      op: z.literal('waitingProfile'),
      ...base,
      alias: call.or(z.literal('')).optional(),
      photo: jpeg.refine(smallFrame).nullable().optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal('verifySetup'),
      setup: z.string().min(1).max(180),
      link: z.literal(true).optional(),
    })
    .strict(),
  z.object({ op: z.literal('create'), data: createInput, shareUsage: z.boolean().optional() }).strict(),
  z.object({ op: z.literal('checkRelease'), ...base }).strict(),
  z
    .object({
      op: z.literal('storage'),
      ...base,
      days: z.union([z.literal(0), z.literal(90), z.literal(365)]),
      apply: z
        .object({
          revision: z.number().int().positive(),
          cutoff: z.number().int(),
          count: z.number().int().nonnegative(),
          bytes: z.number().int().nonnegative(),
        })
        .strict()
        .optional(),
    })
    .strict(),
  z.object({ op: z.literal('reporting'), ...base, enabled: z.boolean() }).strict(),
  z
    .object({ op: z.literal('previewInvite'), ...base, proof: z.string().regex(/^[A-Za-z0-9+/]{43}=$/) })
    .strict(),
  z
    .object({ op: z.literal('join'), ...base, token, name: nickname, courtName: courtName.optional() })
    .strict(),
  z.object({ op: z.literal('device'), ...base, token }).strict(),
  z
    .object({
      op: z.literal('previewRecovery'),
      ...base,
      proof: z.string().regex(/^[A-Za-z0-9+/]{43}=$/),
    })
    .strict(),
  z.object({ op: z.literal('recover'), ...base, token }).strict(),
  z.object({ op: z.literal('savedRecovery'), ...base, stamp: uuid }).strict(),
  z.object({ op: z.literal('reconnect'), ...base, player: id, cancel: z.boolean().optional() }).strict(),
  z
    .object({ op: z.literal('action'), ...base, action: move, revision: z.number().int().positive() })
    .strict(),
  z
    .object({ op: z.literal('issue'), ...base, kind: z.enum(['invite', 'link', 'recovery', 'backup']) })
    .strict(),
  z.object({ op: z.literal('cancel'), ...base, kind: z.enum(['invite', 'link', 'handover']) }).strict(),
  z
    .object({
      op: z.literal('decide'),
      ...base,
      id: uuid,
      accept: z.boolean(),
      photo: jpeg.refine(smallFrame).optional(),
    })
    .strict(),
  z.object({ op: z.literal('revoke'), ...base, id: uuid }).strict(),
  z.object({ op: z.literal('leave'), ...base }).strict(),
  z.object({ op: z.literal('transfer'), ...base, player: id }).strict(),
  z.object({ op: z.literal('accept'), ...base }).strict(),
  z
    .object({
      op: z.literal('push'),
      ...base,
      subscription: browserSubscription.nullable(),
    })
    .strict(),
  z.object({ op: z.literal('nativeAlerts'), ...base, token: nativeToken.nullable() }).strict(),
  z.object({ op: z.literal('testPush'), ...base }).strict(),
  z
    .object({
      op: z.literal('preview'),
      ...base,
      timeZone: z.string().max(64).refine(validZone).optional(),
      text: z.string().min(1).max(8000),
    })
    .strict(),
  z.object({ op: z.literal('eraseProfile'), ...base, confirm: nickname }).strict(),
  z.object({ op: z.literal('delete'), ...base, confirm: z.string().max(42) }).strict(),
])
type Op = z.infer<typeof input>
const enc = new TextEncoder()
const ACCESS = 'Open a valid invite, device link or recovery link.'
function b64(buf: ArrayBuffer | Uint8Array) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}
export function secret() {
  return b64(crypto.getRandomValues(new Uint8Array(32)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}
export async function digest(v: string) {
  return b64(await crypto.subtle.digest('SHA-256', enc.encode(v)))
}
const sessionHash = (rt: Runtime, key: string) => digest(rt.identity ? key + '@' + rt.identity : key)
function compare(a: string | undefined, b: string) {
  if (!a || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return !diff
}
const dayMs = 24 * HOUR
const sessionLifetime = 180 * dayMs
const lastUse = (d: Device) => d.refreshed ?? d.created
const renewalDue = (d: Device, at: number) => at - lastUse(d) >= dayMs
function read(raw: string, at: number) {
  const s = decode<State>(raw)
  if (s.group?.players)
    assignCourts([...s.group.players, ...(s.requests ?? []).filter((r) => r.until > at)])

  // Also applies to native access, private routes and push recipients. Drop
  // idle devices on every read, then persist that cleanup on the next write.
  if (s.devices) s.devices = s.devices.filter((d) => at - lastUse(d) < sessionLifetime)
  return s
}
// Inside the existing revision check, reserve both pending and current labels.
// Only return alternatives derived from the caller's own text.
function checkCourt(g: Group, requests: Pending[], full: string, value?: string, except?: string) {
  if (value === undefined) return
  const used = usedCourts([...g.players.filter((p) => p.id !== except), ...requests])
  if (occupied(value, used))
    return json(
      {
        error: 'That court name’s taken.',
        errorCode: 'courtTaken',
        courtSuggestions: courtFeedback(value, full, used).suggestions,
      },
      400,
    )
}
function loadPolls(s: State, row: Row) {
  if (
    s.availabilityBytes &&
    (!row.availability || enc.encode(row.availability).byteLength !== s.availabilityBytes)
  )
    throw Error('Incomplete availability data')
  if (!row.availability) return
  const { polls, windows } = JSON.parse(row.availability) as Pick<Group, 'polls' | 'windows'>
  s.group.polls = polls
  s.group.windows = windows
}

function saveWithPolls(store: Store, row: Row, s: State, delta = changes()) {
  const { polls, windows, ...group } = s.group
  const body = polls?.length || windows?.length ? JSON.stringify({ polls, windows }) : null
  if (body !== (row.availability ?? null)) delta.availability = body
  const availabilityBytes = body ? enc.encode(body).byteLength : undefined
  return store.save(row.id, row.rev, encode({ ...s, group, availabilityBytes }), delta)
}

function json(data: Reply, status = 200, cookie?: string, gzip = false) {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Cache-Control': 'private, no-store',
    'X-Riot-Version': version,
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Cookie',
  })
  if (cookie) headers.set('Set-Cookie', cookie)
  const body = JSON.stringify(data)
  // Only the Node host opts in, on a history GET without pending
  // approval codes. Never compress setup, device or recovery secrets.
  if (data.sync && data.board && !data.board.pending.length) {
    headers.set('Vary', 'Cookie, Accept-Encoding')
    if (gzip && body.length >= 4096) {
      headers.set('Content-Encoding', 'gzip')
      const stream = new Response(body).body!.pipeThrough(new CompressionStream('gzip'))
      return new Response(stream, { status, headers })
    }
  }
  return new Response(body, { status, headers })
}
function prefix(rt: Runtime) {
  return (rt.secure ? '__Host-' : '') + 'riot-'
}
function cookie(id: ID, key: string, rt: Runtime) {
  return (
    prefix(rt) +
    id +
    '=' +
    key +
    '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
    (key ? sessionLifetime / 1000 : 0) +
    (rt.secure ? '; Secure' : '')
  )
}
function sessions(req: Request, rt: Runtime) {
  const result = new Map<ID, string>()
  for (const raw of (req.headers.get('cookie') ?? '').split(';')) {
    const [k, v] = raw.trim().split('=')
    if (k.startsWith(prefix(rt)) && token.safeParse(v).success) {
      const group = k.slice(prefix(rt).length)
      if (uuid.safeParse(group).success && result.size < 16) result.set(group, v)
    }
  }
  return result
}
// Reuse the exact device and retirement checks for cloud-only routes.
// A pending request is never a billing identity.
export async function signedInPlayer(request: Request, rt: Runtime, group: string) {
  const key = sessions(request, rt).get(group)
  if (!key) return
  const row = await rt.store.read(group)
  if (!row) return
  const s = read(row.body, (rt.now || Date.now)())
  const current = s.group && device(s, await sessionHash(rt, key))
  if (!current) return
  return { player: current.player, admin: s.group.owner === current.player, device: current.id }
}
function label(req: Request) {
  const ua = req.headers.get('User-Agent') ?? ''
  if (ua === 'RiotNative/iOS') return 'iOS · Padel Riot'
  if (ua === 'RiotNative/Android') return 'Android · Padel Riot'
  const device = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Macintosh/.test(ua)
          ? 'Mac'
          : /Windows/.test(ua)
            ? 'Windows'
            : 'Browser'
  return (
    device +
    ' · ' +
    (/Edg\//.test(ua)
      ? 'Edge'
      : /Firefox/.test(ua)
        ? 'Firefox'
        : /Chrome|CriOS/.test(ua)
          ? 'Chrome'
          : /Safari/.test(ua)
            ? 'Safari'
            : 'Web')
  )
}
function device(s: State, hash: string) {
  return s.devices.find((d) => d.hash === hash && active(s.group).some((p) => p.id === d.player))
}
function allowed(key: Credential | undefined, hash: string, now: number) {
  return key && key.until > now && compare(key.hash, hash)
}
// One list of active credentials for both the non-consuming preview and
// final recovery. A host reset follows its owner, never a new organiser.
function recoveryKeys(s: State, rt: Runtime, at: number) {
  const owner = s.group.owner
  const list: { id: ID; key: string; reconnect?: true }[] = []
  if (s.recovery) list.push({ id: owner, key: s.recovery })
  const reset = s.organiserReset
  if (!rt.publicBeta && reset?.player === owner && reset.until > at)
    list.push({ id: owner, key: reset.hash, reconnect: true })
  for (const [id, link] of Object.entries(s.reconnect ?? {}))
    if (id !== owner && link.until > at) list.push({ id, key: link.hash, reconnect: true })
  for (const [id, key] of Object.entries(s.memberKeys ?? {})) if (id !== owner) list.push({ id, key })
  return list
}
// A preview never needs the kit. Older headers can omit this optional hint,
// and a style saved by an older host can make the previous hint stale.
function courtPalette(s: State) {
  const saved = s.invitePalette
  if (!saved || saved.at !== s.group.styleAt) return
  const { palette } = saved
  return palette !== 'riot' && palettes.includes(palette) ? palette : undefined
}
function admissionColour(s: State, rt: Runtime) {
  const colour = nextColour(s.group.players)
  return { colour, avatarRGB: rt.nativePlatform ? playerRGB(colour) : undefined }
}
function snapshot(
  s: State,
  hash: string,
  rev: number,
  now: number,
  rt: Runtime,
  view: Projection = {},
  native?: Group,
): Reply {
  const d = device(s, hash)
  if (!d) {
    const request = s.requests.find((r) => r.session === hash && r.until > now)
    requireOK(request, ACCESS)
    // A waiting session can only read its own draft and the invitation context.
    return {
      waiting: {
        name: request.name,
        ...admissionColour(s, rt),
        courtName: request.courtName,
        until: request.until,
        code: request.code,
        squad: s.group.name,
        palette: courtPalette(s),
        organiser: name(s.group, s.group.owner),
        photos: s.group.settings.photos,
        hasPhoto: s.group.settings.photos && !!request.photo,
        alias: request.alias,
        alert: !!request.alert,
        vapid: rt.nativePlatform ? undefined : (s.notificationKeys || rt.keys)?.publicKey,
        nativeAlerts: !!(rt.publicBeta && rt.nativePlatform && rt.alerts?.available(rt.nativePlatform)),
      },
    }
  }
  const owner = d.player === s.group.owner
  const board: Board = {
    profileCheck: true,
    group: filterBoard(native ?? structuredClone(s.group), d.player, now),
    me: d.player,
    now,
    revision: rev,
    hasBackup: !owner && !!s.memberKeys?.[d.player],
    recoveryReminder: owner ? s.recoveryReminder : undefined,
    usageSharing: owner && rt.reportUsage && !rt.publicBeta ? !!s.reporting : undefined,
    space: owner && !rt.publicBeta ? s.archive?.space : undefined,
    host: owner && !rt.publicBeta ? { version, api: protocol } : undefined,
    archiveBudget: owner ? allowance(rt) : undefined,
    latestDraw:
      s.archive?.latestDraw && now - s.archive.latestDraw.at < 9000 ? s.archive.latestDraw : undefined,
    detail: view.detail,
    away: view.away,
    pending: owner
      ? s.requests
          .filter((r) => r.until > now)
          .map(({ id, name, courtName, code, until, noticeId, photo }, index) => ({
            id,
            // Only the first request can preview the next slot. Admission order is up to the organiser.
            ...(index === 0 ? admissionColour(s, rt) : {}),
            name,
            courtName,
            code,
            until,
            noticeId,
            hasPhoto: !!(s.group.settings.photos && photo),
          }))
      : [],
    devices: s.devices
      .filter((other) => other.player === d.player)
      .map(({ id, label, created, sub, native }) => ({
        id,
        label,
        created,
        current: d.id === id,
        push: !!(sub || native),
      })),
    inviteUntil: owner ? s.invite?.until : undefined,
    reconnectUntil:
      owner && s.reconnect
        ? Object.fromEntries(
            Object.entries(s.reconnect)
              .filter(([, r]) => r.until > now)
              .map(([id, r]) => [id, r.until]),
          )
        : undefined,
    vapid: (s.notificationKeys || rt.keys)?.publicKey,
    handover:
      s.handover && s.handover.until > now && (owner || d.player === s.handover.to)
        ? s.handover
        : undefined,
  }
  return { board, sync: view.sync }
}

async function currentView(
  rt: Runtime,
  u: URL,
  id: string,
  hash: string,
  at: number,
  onRenew?: () => void,
): Promise<Reply> {
  for (let tries = 0; tries < 6; tries++) {
    const row = await rt.store.read(id, true)
    requireOK(row, ACCESS)
    const s = read(row.body, at)
    requireOK(s.group, ACCESS)
    const d = device(s, hash)
    if (!d) return snapshot(s, hash, row.rev, at, rt)
    // Only a member triggers a lazy upgrade. Do not replay the history
    // migration when only inline polls from a previous version need moving.
    const inline = !!(s.group.windows || s.group.polls)
    loadPolls(s, row)
    if (!s.archive || inline) {
      const delta = s.archive ? changes() : track(s)(row.rev + 1)
      await saveWithPolls(rt.store, row, s, delta)
      continue
    }
    if (onRenew && renewalDue(d, at)) {
      // Recheck the credential after any concurrent revocation. Only the
      // request that wins the write may refresh this browser's cookie.
      d.refreshed = at
      s.gameplayRev ??= row.rev
      if (await saveWithPolls(rt.store, row, s)) onRenew()
      continue
    }
    // Native reads attach a fresh archive to a small, private header copy.
    // Keep the original players for two-way block checks on season highlights.
    const native = rt.renderNative ? structuredClone(s.group) : undefined
    const view = native
      ? await loadForNative(rt.store, native, u, at)
      : await loadView(rt.store, s, u, row.rev, at)
    if (rt.publicBeta) (native ?? s.group).settings.capacity = 0
    const result = snapshot(s, hash, row.rev, at, rt, view, native)
    const wrapped = !rt.renderNative && u.searchParams.get('focus') === 'wrapped'
    if (result.board && (wrapped || (rt.renderNative && u.searchParams.get('stats') === '1'))) {
      if (wrapped) result.board.detail = 'wrapped'
      const { me } = result.board
      result.board.excuses = s.group.settings.chat
        ? (await rt.store.excuses(id)).flatMap((row) => {
            const line = visibleExcuse(s.group, me, JSON.parse(row.game), JSON.parse(row.post), at)
            return line ? [line] : []
          })
        : []
    }
    if (rt.covered && result.board) {
      const { me, group } = result.board
      const focus = u.searchParams.get('focus')
      const games = group.games.filter(
        (m) => !m.score && !m.cancelled && m.slots.length === 4 && (!focus || m.id === focus),
      )
      const seats = [...new Set([me, ...games.flatMap((m) => m.slots)])]
      const paid = await rt.covered(id, seats)
      // Give the viewer their own status and a head count. No other player's
      // account, receipts, billing status or store is visible in a squad response.
      result.board.passes = {
        mine: paid.has(me),
        ready: Object.fromEntries(games.map((m) => [m.id, m.slots.filter((p) => paid.has(p)).length])),
      }
    }
    // Refuse a torn view, including when this device has just been revoked.
    if ((await rt.store.revision(id)) !== row.rev) continue
    return result
  }
  return { error: 'The squad is busy. Try opening it again.', errorCode: 'conflict' }
}
async function verifySetup(rt: Runtime, setup?: string) {
  const hash = await digest(setup || '')
  if (rt.singleInstall) {
    requireOK(
      !(await rt.store.occupied()),
      'This clubhouse is already set up. Use an invite, device or recovery link.',
    )
    requireOK(
      !!setup && compare(rt.setupHash, hash),
      'That setup code didn’t match. Use the code from your Cloudflare setup.',
    )
    // All setup codes compete for one database-unique slot, even across deployments.
    return 'cloudflare:first-squad'
  }
  requireOK(
    rt.operator || (!!setup && compare(rt.setupHash, hash)),
    'Use the private setup link supplied by your host.',
  )
  return rt.operator ? null : hash
}

export async function notificationKeys(subject: string): Promise<Keys> {
  // Keep the Web Push signing key independent of both the setup code and draw receipts.
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ])
  const { d } = await crypto.subtle.exportKey('jwk', pair.privateKey)
  const raw = await crypto.subtle.exportKey('raw', pair.publicKey)
  const publicKey = b64(raw).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
  return { publicKey, privateKey: d!, subject }
}

async function create(req: Request, rt: Runtime, a: Extract<Op, { op: 'create' }>, at: number) {
  const bootstrap = await verifySetup(rt, a.data.setup)
  if (rt.publicBeta) a.data.settings.capacity = 0
  else requireOK(a.data.settings.capacity >= 4, 'Choose a squad size.')
  if (rt.publicBeta) {
    // New clubs allocate long-lived storage. A crowded club Wi-Fi network may
    // share an address, and some hosting providers omit addresses entirely.
    const hour = Math.floor(at / HOUR)
    const key = await digest('new-squad:' + (rt.ip ?? 'shared') + ':' + hour)
    const count = await rt.store.limit(key, at + HOUR, at)
    if (count > (rt.ip ? 12 : 180))
      return json({ error: 'Lots of new squads. Try again in an hour.' }, 429)
  }
  const key = secret(),
    session = await sessionHash(rt, key),
    me = uid(),
    id = uid()
  const g = initial(
    id,
    a.data.name,
    { id: me, name: a.data.admin, courtName: a.data.courtName },
    a.data.settings,
  )
  assignCourts(g.players)
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ])
  g.publicKey = await crypto.subtle.exportKey('jwk', pair.publicKey)
  const recovery = secret()
  const s: State = {
    archive: emptyArchive(),
    group: g,
    devices: [{ id: uid(), label: label(req), created: at, player: me, hash: session }],
    requests: [],
    notificationKeys:
      (rt.singleInstall || rt.publicBeta) && !rt.keys
        ? await (rt.originKeys?.() ?? notificationKeys(new URL(req.url).origin))
        : undefined,
    privateKey: await crypto.subtle.exportKey('jwk', pair.privateKey),
    recovery: await digest(recovery),
    recoveryReminder: uid(),
  }
  const portrait = a.data.photo
  if (portrait) {
    requireOK(g.settings.photos, 'The organiser has turned off profile uploads.')
    g.players[0].photo = portrait
    g.players[0].chosePhoto = true
    s.archive!.photosAt = 1
    s.archive!.space.photoBytes = portrait.length
    reserveSpace(allowance(rt), 0, s.archive!.space, {
      type: 'profile',
      name: g.players[0].name,
      alias: '',
      photo: portrait,
    })
  }
  if (a.shareUsage && rt.reportUsage && !rt.publicBeta) s.reporting = { token: secret(), sentAt: 0 }
  if (rt.publicBeta || s.reporting)
    record(s, at, rt.nativePlatform, req.headers.get('Accept-Language'), 'create')
  if (rt.publicBeta && req.headers.get('X-Riot-Source') === 'demo' && s.usage) s.usage.fromDemo = true
  const report = prepareCounts(s, rt, id, 1, at, true)
  requireOK(
    await rt.store.insert(id, encode(s), bootstrap, portrait ? [me, portrait] : undefined),
    'This setup link was already used. Try a device or recovery link.',
  )
  await report?.()
  return json(
    {
      ...snapshot(s, session, 1, at, rt),
      token: { kind: 'recovery', value: recovery, reminder: s.recoveryReminder },
    },
    201,
    cookie(id, key, rt),
  )
}
async function signNew(s: State) {
  const unsigned = s.group.games.flatMap((m) => m.records).filter((r) => !r.signature)
  if (!unsigned.length) return
  const k = await crypto.subtle.importKey(
    'jwk',
    s.privateKey,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
  for (const r of unsigned)
    r.signature = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, proofData(r)))
}
// A provider can reject a registration after its owner has already
// replaced it. Re-read before saving and never clear a different endpoint.
async function forgetExpired(rt: Runtime, id: string, expired: Map<string, Device>) {
  if (!expired.size) return
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await rt.store.read(id)
    if (!row) return
    const current = decode<State>(row.body)
    if (!current.archive) return
    let changed = false
    for (const d of current.devices) {
      const old = expired.get(d.id)
      if (!old) continue
      if (
        d.native &&
        old.native &&
        d.native.platform === old.native.platform &&
        d.native.token === old.native.token
      ) {
        delete d.native
        changed = true
      }
      if (
        d.sub &&
        old.sub &&
        d.sub.endpoint === old.sub.endpoint &&
        d.sub.keys.auth === old.sub.keys.auth &&
        d.sub.keys.p256dh === old.sub.keys.p256dh
      ) {
        delete d.sub
        changed = true
      }
    }
    if (!changed || (await rt.store.save(id, row.rev, encode(current), changes()))) return
  }
}

function unregistered(platform: NativeSubscription['platform'], status: number, category: string) {
  return platform === 'iOS'
    ? status === 410 && category === 'Unregistered'
    : status === 404 && category === 'UNREGISTERED'
}

function scheduleWake(s: State, delta: ReturnType<typeof changes>) {
  if (s.heldChanges?.length) delta.wake = Math.min(...s.heldChanges.map((q) => q.due))
  else {
    delete s.heldChanges
    delta.wake = null
  }
}

// Store only notice references. The inbox stays live overnight. Read the
// current players and subscriptions at delivery, never an old list of tokens.
function sendNow(s: State, fresh: Notice[], delta: ReturnType<typeof changes>) {
  const held = new Map(s.heldChanges?.map((q) => [q.id, q.due]))
  const immediate: Notice[] = []
  for (const n of fresh) {
    const due = waitForDaylight(s.group, n)
    if (due) held.set(n.id, due)
    else immediate.push(n)
  }
  if (held.size) {
    const latest = new Set<string>()
    s.heldChanges = []
    for (const n of s.group.notices) {
      const key = n.title + '/' + n.game
      const due = held.get(n.id)
      if (due && !latest.has(key)) s.heldChanges.push({ id: n.id, due })
      latest.add(key)
    }
    scheduleWake(s, delta)
  }
  return immediate
}

export async function flushLateChanges(rt: Runtime) {
  const at = rt.now?.() ?? Date.now()
  const ready = await rt.store.dueChanges(at)
  for (const { squad } of ready) {
    const row = await rt.store.read(squad)
    if (!row) continue
    const s = read(row.body, at)
    const due = new Set(s.heldChanges?.filter((q) => q.due <= at).map((q) => q.id))
    if (!due.size) continue
    const notes: Notice[] = []
    for (const n of s.group.notices) {
      if (!due.has(n.id) || !n.game) continue
      const entry = await rt.store.game(squad, n.game)
      if (!entry) continue
      const game = JSON.parse(entry.body) as Group['games'][number]
      if (game.cancelled || game.score || game.starts <= at) continue
      s.group.games.push(game)
      const current = { ...n, at }
      const after = waitForDaylight(s.group, current)
      if (after) {
        const deferred = s.heldChanges?.find((q) => q.id === n.id)
        if (deferred) deferred.due = after
      } else notes.push(current)
    }
    s.heldChanges = s.heldChanges?.filter((q) => q.due > at)
    const delta = changes()
    scheduleWake(s, delta)
    // Only the winning worker may deliver. A concurrent edit leaves the
    // reminder on the queue for the next pass against the latest line-up.
    if (await rt.store.save(squad, row.rev, encode(s), delta))
      await pushNotices(s, notes, s.notificationKeys || rt.keys, rt)
  }
}
async function pushNotices(s: State, fresh: Notice[], keys: Keys | undefined, rt: Runtime) {
  const expired = new Map<string, Device>()
  for (const n of fresh) {
    const jobs = s.devices.filter(
      (d) => (d.sub || d.native) && !expired.has(d.id) && needsAlert(s.group, n, d.player),
    )
    for (let i = 0; i < jobs.length; i += 4)
      await Promise.allSettled(
        jobs.slice(i, i + 4).map(async (d) => {
          const gone = () => {
            expired.set(d.id, d)
          }
          const sub = d.native
          if (sub && rt.alerts?.available(sub.platform))
            return rt.alerts.send(sub, n, s.group.id, (status, category) => {
              if (unregistered(sub.platform, status, category)) gone()
            })
          if (d.sub && keys) return sendPush(d.sub, n, s.group.id, keys, gone)
          return false
        }),
      )
  }
  await forgetExpired(rt, s.group.id, expired)
}
// Keep IDs referenced by shared scores, cups and signed draw records, with no
// profile or credential attached. No impersonation of the organiser is needed.
function erasePlayer(g: Group, me: ID, nick: string, at: number) {
  for (const m of g.games) {
    if (m.starts > at && !m.score && !m.cancelled && m.answers[me]) withdraw(g, m, me, at, false)
    delete m.answers[me]
    delete m.reactions[me]
    delete m.predictions[me]
    if (m.picked) m.picked = m.picked.filter((x) => x !== me)
    if (m.messages) {
      for (const post of m.messages) if (post.reactions) delete post.reactions[me]
      for (const post of m.messages.filter((x) => x.by === me)) dropPost(m, post.id)
    }
    if (m.seenFloor) delete m.seenFloor[me]
    if (m.seen) {
      const ids = new Set(m.messages?.map((x) => x.id))
      for (const [id, post] of Object.entries(m.seen)) if (id === me || !ids.has(post)) delete m.seen[id]
    }
  }
  removeFromPolls(g, me)
  g.order = g.order.filter((x) => x !== me)
  g.concerns = g.concerns?.filter((c) => c.player !== me && c.from !== me)
  for (const p of g.players) if (p.blocked) p.blocked = p.blocked.filter((id) => id !== me)
  g.players = g.players.map((p) => (p.id === me ? { id: me, name: 'Former player', retired: true } : p))
  // Don't let a stale alert re-identify the departing player.
  g.notices = g.notices.filter((n) => {
    n.read = n.read.filter((id) => id !== me)
    if (n.audience) n.audience = n.audience.filter((id) => id !== me)
    return n.audience?.length !== 0 && !n.title.includes(nick) && !n.body.includes(nick)
  })
}
async function update(
  req: Request,
  rt: Runtime,
  a: Exclude<Op, { op: 'create' | 'verifySetup' | 'previewInvite' | 'previewRecovery' }>,
  current: string,
  at: number,
) {
  const id = a.group
  const paged = incremental(new URL(req.url))
  const replying = a.op === 'action' && ['answer', 'vote', 'windowVote'].includes(a.action.type)
  const attempts = replying ? 10 : 6
  for (let attempt = 0; attempt < attempts; attempt++) {
    // Wait only after a lost compare-and-swap. Stagger readers so a wave
    // of answers does not keep racing against the same revision.
    if (replying && attempt) {
      const spread = Math.min(480, 32 * 2 ** attempt)
      await new Promise((resolve) => setTimeout(resolve, 10 + Math.floor(Math.random() * spread)))
    }
    const row = await rt.store.read(id, true)
    requireOK(row, ACCESS)
    let hash = current,
      set: string | undefined
    const s = read(row.body, at),
      g = s.group
    requireOK(g, ACCESS)
    loadPolls(s, row)
    if (rt.publicBeta) g.settings.capacity = 0
    const capacity = g.settings.capacity || Infinity
    const previousName = g.name,
      previousSettings = g.settings
    let initialBytes = s.archive && archiveSize(s.archive.space)
    const keys = s.notificationKeys || rt.keys
    const before = new Set(g.notices.map((n) => n.id))
    s.requests = s.requests.filter((r) => r.until > at)
    const d = device(s, hash)
    let reply: Reply = {}
    let forget: string | undefined
    let approved: ApprovalAlert | undefined, portrait: string | undefined
    let collect = track(s)
    if (a.op === 'join' || a.op === 'device' || a.op === 'recover') {
      const proof = await digest(a.token)
      requireOK(
        !d || a.op === 'recover',
        'Already signed into this squad. Switch devices from your profile.',
      )
      const key = secret()
      hash = await sessionHash(rt, key)
      set = cookie(id, key, rt)
      if (a.op === 'join') {
        requireOK(
          allowed(s.invite, proof, at),
          'This invitation has expired or been revoked. Ask for a new link.',
        )
        requireOK(active(g).length < capacity, 'This squad is full.')
        requireOK(
          !s.requests.some((r) => r.session === current),
          'You already have a request awaiting approval.',
        )
        requireOK(
          s.requests.length < 32 &&
            freeName(g, a.name) &&
            !s.requests.some((p) => sameName(p.name, a.name)),
          'Choose another nickname or ask the organiser to review pending requests.',
        )
        const taken = checkCourt(g, s.requests, a.name, a.courtName)
        if (taken) return taken
        const member = {
          name: a.name,
          courtName: a.courtName,
          confirmCourtName: undefined as true | undefined,
        }
        assignCourts([...g.players, ...s.requests, member])
        const code = Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) => n % 10).join('')
        const noticeId = notify(
          g,
          'Join request',
          message('{0} asked to join.', member.courtName ?? a.name),
          at,
          undefined,
          [g.owner],
        )
        s.requests.push({
          id: uid(),
          noticeId,
          session: hash,
          ...member,
          code,
          label: label(req),
          // The invite gates new requests. Each submitted request gets its own day.
          until: at + 24 * HOUR,
        })
      } else {
        const recovery = a.op === 'recover'
        const linked = Object.values(s.links || {}).find((l) => allowed(l, proof, at))?.player
        const credential = recovery
          ? recoveryKeys(s, rt, at).find((c) => compare(c.key, proof))
          : undefined
        const me = recovery ? credential?.id : linked
        requireOK(me && (!d || d.player === me) && player(g, me) && !player(g, me)?.retired, ACCESS)
        if (recovery) {
          s.devices = s.devices.filter((other) => other.player !== me)
          const k = secret()
          if (s.reconnect) delete s.reconnect[me]
          if (me === g.owner) {
            delete s.organiserReset
            s.recovery = await digest(k)
            s.recoveryReminder = uid()
            delete s.handover
            delete s.invite
            s.requests = []
          } else {
            s.memberKeys ??= {}
            s.memberKeys[me] = await digest(k)
            if (s.handover?.to === me) delete s.handover
          }
          reply.token = {
            kind: 'recovery',
            value: k,
            reminder: me === g.owner ? s.recoveryReminder : undefined,
          }
        }
        requireOK(
          s.devices.filter((other) => other.player === me).length < 8,
          'Sign out an old device before linking another.',
        )
        if (s.links) delete s.links[me]
        s.devices.push({ id: uid(), label: label(req), created: at, hash, player: me })
        if (credential?.reconnect)
          notify(g, 'Member reconnected', message('{0} is back on a new device.', name(g, me)), at)
        else
          notify(
            g,
            'A new device joined',
            message('{0} is linked to your profile.', label(req)),
            at,
            undefined,
            [me],
          )
      }
    } else if (a.op === 'approvalAlert' || a.op === 'waitingProfile') {
      // Never accept a request ID or another player's token as authorisation.
      // Approval races leave an existing membership entirely unchanged.
      const pending = s.requests.find((r) => r.session === hash)
      requireOK(!d && pending, 'That request has expired.')
      if (a.op === 'waitingProfile') {
        if (a.alias !== undefined) {
          requireOK(safePost(a.alias), 'Check your message for private links or abusive language.')
          pending.alias = a.alias || undefined
        }
        if (a.photo !== undefined) {
          requireOK(!a.photo || g.settings.photos, 'The organiser has turned off profile uploads.')
          pending.photo = a.photo || undefined
        }
      } else if (!a.delivery) delete pending.alert
      else if ('subscription' in a.delivery) {
        requireOK(keys, 'Push delivery is not configured for this host.')
        pending.alert = { sub: a.delivery.subscription as PushSubscription }
      } else pending.alert = { native: nativeRecipient(rt, a.delivery.token, a.delivery.language) }
    } else if (a.op === 'leave') {
      s.devices = s.devices.filter((x) => x.hash !== hash)
      s.requests = s.requests.filter((x) => x.session !== hash)
      if (!d && s.requests.length === read(row.body, at).requests.length)
        return json({ signedOut: true }, 200, cookie(id, '', rt))
      set = cookie(id, '', rt)
      reply.signedOut = true
    } else {
      requireOK(d, ACCESS)
      const me = d.player
      const owner = () => requireOK(g.owner === me, 'Only the organiser can do that.')
      switch (a.op) {
        case 'checkRelease': {
          owner()
          requireOK(!rt.publicBeta, 'Only available on a self-hosted server.')
          if ((await rt.store.limit('update:' + id + ':' + Math.floor(at / 60000), at + 60000, at)) > 2)
            return json({ error: 'Wait a minute before checking again.' }, 429)
          try {
            const update = await releaseCheck(rt.releaseLookup)
            if ((await rt.store.revision(id)) !== row.rev)
              return json({ error: 'The squad is busy. Try opening it again.' }, 409)
            return json({ update })
          } catch {
            return json({ error: 'Could not reach GitHub. Try again later.' }, 503)
          }
        }
        case 'storage': {
          owner()
          requireOK(s.archive && g.settings.chat, 'Turn on match chat first.')
          const day = 24 * HOUR
          const before = at - day * a.days
          if (!a.apply) {
            const summary = a.days
              ? await rt.store.expired(id, { before, excluding: keepThreads(g, at) })
              : { count: 0, bytes: 0 }
            if ((await rt.store.revision(id)) !== row.rev)
              return json(
                { error: 'The squad is busy. Try opening it again.', errorCode: 'conflict' },
                409,
              )
            return json({ storage: { revision: row.rev, cutoff: before, ...summary } })
          }
          // A preview is bound to the squad revision and chosen period.
          // No last-second reply or second administrator can race deletion.
          if (
            a.apply.revision !== row.rev ||
            a.apply.cutoff > before ||
            a.apply.cutoff < before - 5 * 60_000
          )
            return json({ error: 'Review the storage changes again.', errorCode: 'conflict' }, 409)
          if (a.days) g.retainDays = a.days
          else {
            delete g.retainDays
            delete s.archive.sweptAt
          }
          break
        }
        case 'action': {
          // Undo asks to restore a reply *only* on the revision the player
          // can see. Never race a line-up pick, even after a lost write.
          if (
            a.action.type === 'answer' &&
            req.headers.has('If-Match') &&
            req.headers.get('If-Match') !== '"' + row.rev + '"'
          )
            return json(
              {
                error: 'Someone made a change. Check the updated details and try again.',
                errorCode: 'conflict',
              },
              412,
            )
          if (a.action.type === 'prefs') {
            if (rt.publicBeta) a.action.settings.capacity = 0
            else requireOK(a.action.settings.capacity >= 4, 'Choose a squad size.')
          }
          if (
            [
              'lock',
              'played',
              'pair',
              'score',
              'order',
              'hidePhoto',
              'restrict',
              'remove',
              'edit',
              'enableChat',
              'prefs',
              'style',
              'history',
              'retire',
              'cup',
              'closeCup',
              'resolveCup',
              'resolveFriendly',
            ].includes(a.action.type) &&
            a.revision !== row.rev &&
            !(a.action.type === 'score' && a.action.slots && a.revision < row.rev) &&
            !(
              a.action.type === 'prefs' &&
              // A count on a destructive confirmation belongs to exactly one
              // snapshot. Keep the busy-chat exception for ordinary edits.
              !(g.settings.chat && !a.action.settings.chat) &&
              !(g.settings.photos && !a.action.settings.photos) &&
              a.revision < row.rev &&
              a.revision >= (s.settingsRev ?? row.rev)
            ) &&
            !(
              a.revision < row.rev &&
              a.revision >= (s.gameplayRev ?? row.rev) &&
              ['score', 'pair', 'lock', 'played', 'restrict', 'hidePhoto'].includes(a.action.type)
            )
          )
            return json(
              {
                error:
                  a.action.type === 'prefs'
                    ? 'Squad settings changed on another device. Reopen this page before saving.'
                    : 'Someone made a change. Check the updated details and try again.',
                errorCode: 'conflict',
              },
              409,
            )
          if (initialBytes === undefined && allowance(rt)) {
            // Measure a legacy squad before its first write without mutating
            // the pending upgrade. A refused upload leaves the old row intact.
            const prior: { group: Group; archive?: Archive } = { group: g }
            track(prior)(row.rev)
            initialBytes = archiveSize(prior.archive!.space)
          }
          const turns = s.archive ? await loadForChange(rt.store, g, a.action, at) : undefined
          collect = track(s, a.action)
          const action = a.action
          // For an offline score submission the game ID, four ordered
          // players and empty score form the precondition for a submission.
          // Re-reading this inside the CAS loop handles a lost response too.
          if (action.type === 'score' && action.slots) {
            const m = g.games.find((item) => item.id === action.game)
            const same =
              m &&
              !m.cancelled &&
              m.paired &&
              m.slots.length === 4 &&
              m.slots.every((id, i) => id === action.slots![i])
            if (
              same &&
              m.score &&
              m.review?.by === me &&
              !m.review.change &&
              JSON.stringify(m.score.sets) === JSON.stringify(action.score.sets) &&
              m.score.timed === action.score.timed &&
              m.score.tiebreak === action.score.tiebreak
            ) {
              return json(
                { ...(paged ? {} : await currentView(rt, new URL(req.url), id, hash, at)), game: m.id },
                200,
                undefined,
                rt.gzip,
              )
            }
            if (!same || m?.score)
              return json(
                {
                  error: 'Someone made a change. Check the updated details and try again.',
                  errorCode: 'conflict',
                },
                409,
              )
          }
          if (action.type === 'profile') {
            // Check again on every retry, before offering court-name suggestions.
            const person = player(g, me)
            if (action.before && person && !profileMatches(person, action))
              return json(
                {
                  error: 'Someone made a change. Check the updated details and try again.',
                  errorCode: 'conflict',
                },
                409,
              )
            const taken = checkCourt(g, s.requests, action.name, action.courtName, me)
            if (taken) return taken
          }
          const result = change(g, me, action, at, turns)
          if (result.unchanged)
            return json(
              {
                ...(paged ? {} : await currentView(rt, new URL(req.url), id, hash, at)),
                game: result.game,
              },
              200,
              undefined,
              rt.gzip,
            )
          if (rt.covered && (action.type === 'score' || action.type === 'history')) {
            // The in-memory change above checks authorisation, kickoff and the locked
            // line-up first. Refusing here writes no score, archive, vote or notification.
            const players =
              action.type === 'score'
                ? g.games.find((m) => m.id === action.game)!.slots
                : [...new Set(action.rows.flatMap((r) => r.slots))]
            const passes = await rt.covered(id, players, true)
            if (players.length < 4 || !players.every((player) => passes.has(player))) {
              const missingMine = players.includes(me) && !passes.has(me)
              return json(
                {
                  error: missingMine
                    ? 'Activate your player pass in the app to record this result.'
                    : action.type === 'history'
                      ? 'Every player in the import needs an active pass. No results were saved.'
                      : 'All four players need a pass before this score can be saved.',
                  errorCode: 'membership',
                },
                402,
              )
            }
          }
          reply.game = result.game
          reply.windowId = result.windowId
          reply.importBatch = result.importBatch
          reply.drawId = result.draw?.id
          if (a.action.type === 'retire') {
            const retired = a.action.player
            s.devices = s.devices.filter((d) => d.player !== retired)
            if (s.handover?.to === retired) delete s.handover
            if (s.links) delete s.links[retired]
            if (s.memberKeys) delete s.memberKeys[retired]
            if (s.reconnect) delete s.reconnect[retired]
          }
          await signNew(s)
          break
        }
        case 'reporting': {
          owner()
          requireOK(rt.reportUsage && !rt.publicBeta, ACCESS)
          if (a.enabled) s.reporting ??= { token: secret(), sentAt: 0 }
          else {
            forget = s.reporting?.token
            delete s.reporting
            delete s.usage
          }
          break
        }
        case 'reconnect': {
          owner()
          requireOK(
            a.player !== me && active(g).some((p) => p.id === a.player),
            'Choose another current player.',
          )
          if (a.cancel) {
            if (s.reconnect) delete s.reconnect[a.player]
            break
          }
          const value = secret()
          const until = at + dayMs
          s.reconnect ??= {}
          s.reconnect[a.player] = { hash: await digest(value), until }
          reply.reconnect = { value, until }
          notify(
            g,
            'Personal recovery link',
            message('A new recovery link was created for {0}.', name(g, a.player)),
            at,
            undefined,
            [a.player],
          )
          break
        }
        case 'savedRecovery': {
          owner()
          if (s.recoveryReminder === a.stamp) delete s.recoveryReminder
          break
        }
        case 'issue': {
          if (a.kind === 'invite') {
            owner()
          }
          const key = secret()
          const digestKey = await digest(key)
          if (a.kind === 'backup') {
            requireOK(me !== g.owner, ACCESS)
            s.memberKeys ??= {}
            if (s.reconnect) delete s.reconnect[me]
            s.memberKeys[me] = digestKey
            reply.token = { kind: 'recovery', value: key }
            notify(
              g,
              'Personal recovery link',
              message('A new recovery link was created for {0}.', name(g, me)),
              at,
              undefined,
              [me],
            )
            break
          }
          if (a.kind === 'recovery') {
            owner()
            delete s.organiserReset
            s.recovery = digestKey
            s.recoveryReminder = uid()
            reply.token = { kind: 'recovery', value: key, reminder: s.recoveryReminder }
            break
          }
          const until = at + (a.kind === 'invite' ? 48 * HOUR : 10 * 60_000)
          if (a.kind === 'invite') {
            owner()
            // Upgrade a pre-existing style during an organiser operation.
            // Never read private kit media from a guest request.
            if (g.styleAt && s.invitePalette?.at !== g.styleAt) await loadStyle(rt.store, g)
            s.invite = { hash: digestKey, until }
          } else {
            s.links ??= {}
            s.links[me] = { hash: digestKey, until, player: me }
          }
          reply.token = { kind: a.kind, value: key, until }
          break
        }
        case 'cancel': {
          if (a.kind === 'invite') {
            owner()
            delete s.invite
            s.requests = []
          }
          if (a.kind === 'handover') {
            owner()
            delete s.handover
          }
          if (a.kind === 'link' && s.links) delete s.links[me]
          break
        }
        case 'decide': {
          owner()
          const r = s.requests.find((p) => p.id === a.id)
          requireOK(r, 'That request has expired.')
          if (a.accept) {
            requireOK(
              active(g).length < capacity && freeName(g, r.name),
              'No place available for this player.',
            )
            if (g.styleAt && g.settings.photos) {
              await loadStyle(rt.store, g)
              collect = track(s)
            }
            const p = uid()
            if (a.photo) requireOK(g.settings.photos, 'The organiser has turned off profile uploads.')
            const chosen = g.settings.photos && !!r.photo
            portrait = chosen ? await rt.store.requestPhoto(g.id, r.id, r.photo!) : a.photo
            g.players.push({
              id: p,
              name: r.name,
              courtName: r.courtName,
              confirmCourtName: r.confirmCourtName,
              alias: r.alias,
              photo: portrait,
              chosePhoto: chosen || undefined,
            })
            assignColours(g.players)
            approved = r.alert
            assignStarters(g, p)
            g.order.push(p)
            s.devices.push({ id: uid(), player: p, label: r.label, created: at, hash: r.session })
            notify(
              g,
              message('{0} joined', r.courtName ?? r.name),
              message('The squad has {0} active members.', active(g).length),
              at,
            )
          }
          const handled = g.notices.find((n) => n.id === r.noticeId)
          if (handled?.audience?.includes(me) && !handled.read.includes(me)) handled.read.push(me)
          s.requests = s.requests.filter((u) => u.id !== r.id)
          break
        }
        case 'revoke': {
          requireOK(
            d.id !== a.id && s.devices.some((x) => x.id === a.id && x.player === me),
            'Select another device on your profile.',
          )
          s.devices = s.devices.filter((x) => x.id !== a.id)
          if (s.links) delete s.links[me]
          break
        }
        case 'transfer':
          owner()
          requireOK(
            active(g).some((p) => p.id === a.player) && a.player !== me,
            'Choose another current player.',
          )
          s.handover = { to: a.player, until: at + 24 * HOUR }
          notify(
            g,
            'Admin handover',
            message('{0} offered you the organiser role.', name(g, me)),
            at,
            undefined,
            [a.player],
          )
          break
        case 'accept': {
          requireOK(s.handover?.to === me && s.handover.until > at, 'This offer is no longer active.')
          const old = g.owner
          // A former member's backup must never grant organiser privileges.
          if (s.memberKeys) delete s.memberKeys[me]
          g.owner = me
          if (g.styleAt) g.styleAt = row.rev + 1
          delete s.handover
          delete s.invite
          delete s.links
          delete s.reconnect
          delete s.organiserReset
          s.requests = []
          const k = secret()
          s.recovery = await digest(k)
          s.recoveryReminder = uid()
          reply.token = {
            kind: 'recovery',
            value: k,
            reminder: me === g.owner ? s.recoveryReminder : undefined,
          }
          notify(g, 'New organiser', message('{0} took over from {1}.', name(g, me), name(g, old)), at)
          break
        }
        case 'nativeAlerts': {
          const platform = rt.nativePlatform
          requireOK(rt.publicBeta && platform, ACCESS)
          if (a.token === null) {
            delete d.native
            break
          }
          const preferred = req.headers.get('accept-language')?.slice(0, 2).toLowerCase()
          const recipient = nativeRecipient(
            rt,
            a.token,
            preferred && /^(en|es|it|fr|pt|nl|de|sv|da|fi)$/.test(preferred)
              ? preferred
              : d.native?.language,
          )
          if (
            d.native?.token === a.token &&
            d.native.platform === platform &&
            d.native.language === recipient.language
          )
            return json({})
          for (const other of s.devices)
            if (other.native?.platform === platform && other.native.token === a.token)
              delete other.native
          delete d.sub
          d.native = recipient
          break
        }
        case 'push': {
          if (!a.subscription) {
            delete d.sub
            break
          }
          requireOK(keys, 'Push delivery is not configured for this host.')
          for (const other of s.devices)
            if (other.sub?.endpoint === a.subscription.endpoint) delete other.sub
          delete d.native
          d.sub = a.subscription as PushSubscription
          break
        }
        case 'testPush': {
          let remove = false
          requireOK(d.sub && keys, 'Enable alerts first.')
          const sent = await sendPush(
            d.sub,
            { title: 'Your test alert arrived', body: '', at, id: uid(), read: [] },
            id,
            keys,
            () => {
              remove = true
            },
          ).catch(() => false)
          if (remove) await forgetExpired(rt, id, new Map([[d.id, d]]))
          return json({ sent })
        }
        case 'preview': {
          requireOK(rt.publicBeta || rt.nativePlatform, ACCESS)
          // Read only. No Playtomic login, network fetch, roster or RSVP changes.
          return json(bookingReceipt(a.text, localTime(at, a.timeZone ?? g.settings.timeZone).day))
        }
        case 'eraseProfile': {
          // Any signed-in member may erase only their own profile. Keep the
          // same proof and ownership rules on the web and in both apps.
          const p = player(g, me)
          requireOK(p && !p.retired, ACCESS)
          requireOK(me !== g.owner, 'Transfer ownership or delete the squad first.')
          requireOK(a.confirm === p.name, 'Enter your exact nickname to confirm.')
          if (s.archive) await loadDeparture(rt.store, g, me)
          collect = track(s, { type: 'retire', player: me })
          erasePlayer(g, me, p.name, at)
          if (s.reconnect) delete s.reconnect[me]
          if (s.memberKeys) delete s.memberKeys[me]
          s.devices = s.devices.filter((x) => x.player !== me)
          if (s.handover?.to === me) delete s.handover
          if (s.links) delete s.links[me]
          await signNew(s)
          set = cookie(id, '', rt)
          reply.signedOut = true
          break
        }
        case 'delete':
          owner()
          requireOK(a.confirm === g.name, 'Enter the exact squad name to confirm.')
          if (
            await rt.store.save(id, row.rev, JSON.stringify({ deleted: true }), {
              ...changes(),
              destroy: true,
              unlink: rt.publicBeta ? 'squad' : undefined,
            })
          ) {
            if (s.reporting) await prepareCounts(s, rt, id, row.rev + 1, at, true, s.reporting.token)?.()
            return json({ signedOut: true }, 200, cookie(id, '', rt))
          }
          return json({ error: 'Squad changed. Check again before deleting.' }, 409)
      }
    }
    // Keep no history of players’ free time. Expired polls disappear
    // from reads immediately and from storage on the next squad write.
    if (g.windows?.length) g.windows = openWindows(g, at)
    if (g.polls?.length) g.polls = g.polls.filter((p) => p.starts > at)
    // Recheck real changes to line-ups, portraits and permissions. A
    // receipt, emoji or private block can't alter those preconditions.
    const social =
      a.op === 'action' &&
      [
        'post',
        'erase',
        'seen',
        'read',
        'revealResult',
        'react',
        'predict',
        'vote',
        'windowVote',
        'block',
        'muteChat',
        'reportPost',
        'reportMember',
        'resolveReport',
      ].includes(a.action.type)
    s.gameplayRev = social ? (s.gameplayRev ?? row.rev) : row.rev + 1
    // The rules replace settings (including enableChat). A style pack can
    // also rename the squad. Preserve the edit point across unrelated saves.
    s.settingsRev =
      previousName !== g.name || previousSettings !== g.settings
        ? row.rev + 1
        : (s.settingsRev ?? row.rev)
    if (a.op === 'action' && a.action.type === 'prefs') reply.settingsRevision = s.settingsRev
    if (!g.settings.photos) for (const r of s.requests) delete r.photo
    const delta = collect(row.rev + 1)
    if (delta.style === null) delete s.invitePalette
    else if (g.styleAt && g.style && palettes.includes(g.style.palette))
      s.invitePalette = { at: g.styleAt, palette: g.style.palette }
    if (
      g.retainDays &&
      s.archive &&
      g.settings.chat &&
      (a.op === 'storage' ||
        (a.op === 'action' && a.action.type === 'post' && at - (s.archive.sweptAt ?? 0) >= 24 * HOUR))
    ) {
      const cutoff = a.op === 'storage' ? a.apply!.cutoff : at - g.retainDays * 24 * HOUR
      const protectedGames = keepThreads(g, at)
      if (a.op === 'action' && a.action.type === 'post') protectedGames.push(a.action.game)
      const rule = { before: cutoff, excluding: protectedGames }
      const expired = await rt.store.expired(id, rule)
      if (a.op === 'storage' && (expired.count !== a.apply!.count || expired.bytes !== a.apply!.bytes))
        return json({ error: 'Review the storage changes again.', errorCode: 'conflict' }, 409)
      s.archive.sweptAt = at
      if (expired.count) {
        delta.prune = rule
        s.archive.space.chatBytes = Math.max(0, s.archive.space.chatBytes - expired.bytes)
        // Rehydrate summaries, including non-expired thread counts.
        s.archive.socialAt = row.rev + 1
      }
    }
    if (rt.publicBeta) {
      if (a.op === 'eraseProfile' && d) delta.unlink = { player: d.player }
      else if (a.op === 'action' && a.action.type === 'retire')
        delta.unlink = { player: a.action.player }
    }
    // Older installed clients expect the entire squad in the response.
    // Prompt them to reload before committing a change they cannot read.
    if (!paged && !reply.signedOut) checkLegacySize(s.archive!.space)
    if (a.op === 'decide' && portrait && initialBytes !== undefined)
      reserveSpace(allowance(rt), initialBytes, s.archive!.space, {
        type: 'starter',
        player: a.id,
        photo: portrait,
      })
    if (a.op === 'action' && initialBytes !== undefined)
      reserveSpace(allowance(rt), initialBytes, s.archive!.space, a.action)
    if (rt.publicBeta || (rt.reportUsage && s.reporting)) {
      const feature: Category | undefined =
        a.op === 'action'
          ? a.action.type === 'read' ||
            a.action.type === 'revealResult' ||
            a.action.type === 'pinBadge' ||
            a.action.type === 'block' ||
            a.action.type === 'restrict' ||
            a.action.type === 'reportMember' ||
            a.action.type === 'reportPost' ||
            a.action.type === 'resolveReport' ||
            a.action.type === 'hidePhoto' ||
            a.action.type === 'muteChat' ||
            a.action.type === 'seen' ||
            a.action.type === 'erase' ||
            a.action.type === 'closePoll' ||
            a.action.type === 'order' ||
            a.action.type === 'edit' ||
            a.action.type === 'remove' ||
            a.action.type === 'resolveCup' ||
            a.action.type === 'resolveFriendly'
            ? undefined
            : a.action.type === 'findGame'
              ? 'ask'
              : a.action.type === 'windowVote'
                ? 'vote'
                : a.action.type === 'starter'
                  ? 'profile'
                  : a.action.type === 'enableChat'
                    ? 'prefs'
                    : a.action.type === 'played'
                      ? 'pair'
                      : a.action.type
          : a.op === 'issue' && a.kind === 'invite'
            ? 'invite'
            : a.op === 'decide'
              ? a.accept
                ? 'approveJoin'
                : 'rejectJoin'
              : a.op === 'join' || a.op === 'device' || a.op === 'recover'
                ? a.op
                : a.op === 'accept'
                  ? 'transfer'
                  : a.op === 'eraseProfile'
                    ? 'retire'
                    : (a.op === 'push' && a.subscription) || (a.op === 'nativeAlerts' && a.token)
                      ? 'alerts'
                      : undefined
      record(
        s,
        at,
        rt.nativePlatform,
        req.headers.get('Accept-Language'),
        feature,
        a.op === 'action' && a.action.type === 'book' && !!a.action.booking.link,
      )
    }
    const report = prepareCounts(
      s,
      rt,
      id,
      row.rev + 1,
      at,
      a.op === 'reporting' ||
        a.op === 'decide' ||
        a.op === 'eraseProfile' ||
        (a.op === 'action' &&
          ['retire', 'score', 'history', 'approve', 'cup', 'closeCup'].includes(a.action.type)),
      forget,
    )
    const fresh = g.notices.filter((n) => !before.has(n.id))
    if (d) for (const notice of fresh) if (!drawOutcome(notice) && !notice.cup) notice.skip = d.player
    const immediate = sendNow(s, fresh, delta)
    if (!(await saveWithPolls(rt.store, row, s, delta))) continue
    // Only the winning save sends the one-off alert. The new device does
    // not inherit a subscription for matches or any other notifications.
    if (approved) {
      const note: Notice = { title: 'You’re in!', welcome: true, body: '', at, id: uid(), read: [] }
      const delivery = Promise.resolve()
        .then(() => {
          if ('native' in approved) return rt.alerts?.send(approved.native, note, id)
          if (keys) return sendPush(approved.sub, note, id, keys)
        })
        .catch(() => false)
      if (rt.defer) rt.defer(delivery)
      else await delivery
    }
    await report?.()
    if (a.op !== 'eraseProfile' && (keys || rt.alerts) && immediate.length) {
      const p = pushNotices(s, immediate, keys, rt).catch(() => {})
      if (rt.defer) rt.defer(p)
      else await p
    }
    return json(
      {
        ...(reply.signedOut || paged ? {} : await currentView(rt, new URL(req.url), id, hash, at)),
        ...reply,
      },
      200,
      set,
    )
  }
  // No save won. Only this response is safe for the client to repeat.
  return json(
    { error: 'Another player is saving. Please retry.', errorCode: replying ? 'retryReply' : undefined },
    409,
  )
}
export const bodyLimit = (url: URL) => (url.searchParams.has('kit') ? maxKitBytes + 4096 : 225_000)
async function parse(req: Request, limit: number) {
  requireOK(Number(req.headers.get('content-length') || 0) <= limit, 'That upload is too large.')
  const reader = req.body?.getReader()
  requireOK(reader, 'Empty request.')
  const decoder = new TextDecoder()
  let raw = '',
    bytes = 0
  while (true) {
    const part = await reader.read()
    if (part.done) break
    bytes += part.value.byteLength
    if (bytes > limit) {
      await reader.cancel()
      throw new RuleError('That upload is too large.')
    }
    raw += decoder.decode(part.value, { stream: true })
  }
  try {
    return input.safeParse(JSON.parse(raw + decoder.decode()))
  } catch {
    throw new RuleError('Invalid request.')
  }
}
export async function handle(req: Request, rt: Runtime): Promise<Response> {
  try {
    const u = new URL(req.url)
    const all = sessions(req, rt),
      now = rt.now || Date.now
    if (req.method === 'GET') {
      if (!u.searchParams.has('group')) {
        const groups = []
        for (const [id, key] of all) {
          const row = await rt.store.read(id)
          if (!row) continue
          const s = read(row.body, now())
          if (!s.group) continue
          const hash = await sessionHash(rt, key),
            pending = !device(s, hash)
          if (!pending || s.requests.some((p) => p.session === hash && p.until > now()))
            groups.push({ id, name: s.group.name, pending })
        }
        const installation = rt.singleInstall
          ? (await rt.store.occupied())
            ? 'claimed'
            : rt.setupHash
              ? 'ready'
              : 'missing'
          : undefined
        return json({
          lobby: {
            operator: !!rt.operator,
            groups,
            installation,
            canReport:
              rt.reportUsage && !rt.publicBeta && (!rt.singleInstall || installation === 'ready')
                ? true
                : undefined,
          },
        })
      }
      const id = u.searchParams.get('group')!,
        key = all.get(id)
      requireOK(key, ACCESS)
      const hash = await sessionHash(rt, key)
      const row = await rt.store.read(id)
      requireOK(row, ACCESS)
      const s = read(row.body, now())
      requireOK(s.group, ACCESS)
      // Explicit organiser request only. A normal club snapshot must never
      // expose unclaimed portraits or download the private audio bank.
      if (u.searchParams.has('kitAt')) {
        const g = s.group
        requireOK(device(s, hash)?.player === g.owner, ACCESS)
        requireOK(
          String(g.styleAt ?? 0) === u.searchParams.get('kitAt'),
          'Squad style changed. Reopen this page before saving.',
        )
        if (s.archive) await loadStyle(rt.store, g)
        const bank = s.archive && g.style?.clips.length ? await rt.store.audio(id) : undefined
        const audio = bank ? JSON.parse(bank.audio) : (g.audio ?? [])
        requireOK(
          (await rt.store.revision(id)) === row.rev && audio.length === (g.style?.clips.length ?? 0),
          'The squad is busy. Try opening it again.',
        )
        return json(
          { editingKit: squadKit(g.name, g.style ?? blankStyle(), audio) },
          200,
          undefined,
          rt.gzip,
        )
      }
      if (u.searchParams.has('audio')) {
        requireOK(device(s, hash), ACCESS)
        requireOK(
          s.group.styleAt && String(s.group.styleAt) === u.searchParams.get('audio'),
          'Squad style changed. Reopen this page before saving.',
        )
        const bank = await rt.store.audio(id)
        requireOK((await rt.store.revision(id)) === row.rev, 'The squad is busy. Try opening it again.')
        return json({ audio: bank ? JSON.parse(bank.audio) : [] }, 200, undefined, rt.gzip)
      }
      const current = device(s, hash)
      if (
        u.searchParams.get('wait') === '1' &&
        row.rev === Number(u.searchParams.get('rev')) &&
        !(current && renewalDue(current, now()))
      ) {
        requireOK(current, ACCESS)
        // A wake-up hint can only shorten the wait. currentView still checks
        // server time, the active device, and the revision on every response.
        const hint = Number(u.searchParams.get('wake'))
        const wake = Number.isSafeInteger(hint) && hint > 0 ? hint : Infinity
        const end = Date.now() + 16_000
        for (let i = 0; i < 15; i++) {
          if (req.signal.aborted) return json({ unchanged: true })
          const left = wake - now()
          if (left <= 0) break
          await new Promise((r) => setTimeout(r, Math.min(1050, left)))
          if (req.signal.aborted) return json({ unchanged: true })
          if (now() >= wake || (await rt.store.revision(id)) !== row.rev) break
          // A pass can be restored on another device without a match edit.
          if (i === 14 || Date.now() >= end) {
            if (!(rt.covered && u.searchParams.get('focus'))) return json({ unchanged: true })
            break
          }
        }
      }
      let refreshed = false
      const result = await currentView(rt, u, id, hash, now(), () => {
        refreshed = true
      })
      if (rt.renderNative && result.board) return await rt.renderNative(result.board)
      return json(
        result,
        result.error ? 409 : 200,
        refreshed && result.board ? cookie(id, key, rt) : undefined,
        rt.gzip,
      )
    }
    if (req.method !== 'POST') return json({ error: 'Use GET or POST.' }, 405)
    const origin = req.headers.get('Origin')
    if (
      req.headers.get('X-Riot') !== '1' ||
      origin !== (rt.origin || u.origin) ||
      req.headers.get('Sec-Fetch-Site') === 'cross-site' ||
      req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json'
    )
      return json({ error: 'Open the app on its original site and try again.' }, 403)
    const kit = u.searchParams.get('kit')
    if (kit !== null) {
      const key = all.get(kit)
      requireOK(key, ACCESS)
      const row = await rt.store.read(kit)
      requireOK(row, ACCESS)
      const s = read(row.body, now())
      requireOK(s.group && device(s, await sessionHash(rt, key))?.player === s.group.owner, ACCESS)
    }
    const data = await parse(req, bodyLimit(u))
    if (!data.success)
      return json({ error: 'Check the fields and try again.', errorCode: 'invalid' }, 400)
    const a = data.data,
      at = now()
    if (kit !== null)
      requireOK(a.op === 'action' && a.action.type === 'style' && a.group === kit, 'Invalid request.')
    const gate = [
      'verifySetup',
      'create',
      'previewInvite',
      'previewRecovery',
      'join',
      'device',
      'recover',
      'testPush',
    ].includes(a.op)
    const bucket = await digest(
      [gate ? 'access' : 'write', rt.ip || 'local', Math.floor(at / 60000)].join(':'),
    )
    if ((await rt.store.limit(bucket, at + 60_000, at)) > (gate ? 30 : 350))
      return json({ error: 'Lots of requests. Try again in a minute.' }, 429)
    if (a.op === 'verifySetup') {
      // A link preview is read-only. Authenticate the supplied key before
      // looking it up. The unique insert at creation remains authoritative.
      requireOK(
        rt.singleInstall ||
          (a.link &&
            !rt.operator &&
            !rt.publicBeta &&
            !!rt.setupHash &&
            /^[A-Za-z0-9_-]{43}$/.test(a.setup)),
        'Use a private setup link on this host.',
      )
      const bootstrap = await verifySetup(rt, a.setup)
      if (!rt.singleInstall && bootstrap)
        requireOK(
          !(await rt.store.occupied(bootstrap)),
          'This setup link was already used. Try a device or recovery link.',
        )
      return json({ verified: true })
    }
    if (a.op === 'previewRecovery') {
      const row = await rt.store.read(a.group)
      const state = row && read(row.body, at)
      requireOK(state?.group, ACCESS)
      const proofs = await Promise.all(
        recoveryKeys(state, rt, at).map(async (c) => ({
          id: c.id,
          proof: await digest(recoveryTag + c.key),
        })),
      )
      const id = proofs.find((c) => compare(c.proof, a.proof))?.id
      const key = all.get(a.group)
      const signed = key && device(state, await sessionHash(rt, key))
      const target = id && player(state.group, id)
      requireOK(target && !target.retired && (!signed || signed.player === id), ACCESS)
      return json({ recoveryPreview: { squad: state.group.name, player: target.name } })
    }
    if (a.op === 'previewInvite') {
      const row = await rt.store.read(a.group)
      const state = row && read(row.body, at)
      const g = state?.group
      const invite = state?.invite
      const proof = await digest(previewTag + (invite?.hash ?? ''))
      requireOK(
        g && invite && invite.until > at && compare(proof, a.proof),
        'This invitation has expired or been revoked. Ask for a new link.',
      )
      const roster = active(g)
      const photos: string[] = []
      if (g.settings.photos) {
        // Reuse only assigned portraits. A kit can contain unclaimed starter
        // photos and the private sound bank, so never load it for this view.
        const stored = state.archive
          ? new Map((await rt.store.photos(g.id)).map((p) => [p.player, p.body]))
          : undefined
        for (const p of roster) {
          const photo = stored ? stored.get(p.id) : p.photo
          if (photo) photos.push(photo)
        }
      }
      const next = state.archive
        ? await rt.store.nextStart(g.id, at)
        : g.games.filter((m) => !m.cancelled && m.starts >= at).sort((a, b) => a.starts - b.starts)[0]
            ?.starts
      const nextDay =
        next === undefined ? undefined : new Date(localTime(next, g.settings.timeZone).day).getUTCDay()
      const full = !rt.publicBeta && g.settings.capacity > 0 && roster.length >= g.settings.capacity
      return json({
        invitation: {
          squad: g.name,
          palette: courtPalette(state),
          organiser: name(g, g.owner),
          players: roster.length,
          full: full || undefined,
          ...(full ? {} : admissionColour(state, rt)),
          nextDay,
          photos: photos.length ? photos : undefined,
        },
      })
    }
    if (a.op === 'create') return await create(req, rt, a, at)
    const key = all.get(a.group)
    if (!gate && a.op !== 'leave') requireOK(key, ACCESS)
    return await update(req, rt, a, key ? await sessionHash(rt, key) : '', at)
  } catch (e) {
    if (e instanceof RuleError)
      return json(
        { error: e.message, errorCode: e.message === ACCESS ? 'access' : 'validation' },
        e.message === ACCESS ? 403 : 400,
      )
    // Never attach cookies, group details or secret links to diagnostics.
    console.error('Padel Riot request failed', e instanceof Error ? e.name : 'unknown')
    return json({ error: 'Couldn’t complete that request. Check your connection and retry.' }, 500)
  }
}
