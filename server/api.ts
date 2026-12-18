import { z } from 'zod'
import type { PushSubscription } from '@block65/webcrypto-web-push'
import { changes, type Store } from './store.js'
import {
  decode,
  encode,
  emptyArchive,
  checkLegacySize,
  reserveSpace,
  incremental,
  loadForChange,
  loadStyle,
  loadView,
  track,
  type Archive,
  type Projection,
} from './archive.js'
import { type Keys, sendPush, validPush } from './push.js'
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
  type Group,
  type ID,
  type Board,
  type RequestInfo,
} from '../shared/model.js'
import { proofData } from '../shared/rotation.js'
import { assignStarters, maxKitBytes } from '../shared/identity.js'
import { change, notify, message, boardFor, freeName } from '../shared/play.js'
import { nickname, createInput, move, id } from '../shared/schema.js'
import type { Reply } from '../shared/protocol.js'

type Device = {
  id: ID
  label: string
  hash: string
  created: number
  player: ID
  sub?: PushSubscription
}
type Pending = RequestInfo & { session: string; label: string }
type Credential = { hash: string; until: number; player?: ID }
type State = {
  archive?: Archive
  group: Group
  devices: Device[]
  requests: Pending[]
  invite?: Credential
  links?: Record<ID, Credential>
  recovery?: string
  notificationKeys?: Keys
  privateKey: JsonWebKey
  handover?: { to: ID; until: number }
}
export type Runtime = {
  store: Store
  archiveBudget?: number
  gzip?: boolean
  operator?: boolean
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
const input = z.discriminatedUnion('op', [
  z.object({ op: z.literal('verifySetup'), setup: z.string().min(1).max(180) }).strict(),
  z.object({ op: z.literal('create'), data: createInput }).strict(),
  z.object({ op: z.literal('join'), ...base, token, name: nickname }).strict(),
  z.object({ op: z.literal('device'), ...base, token }).strict(),
  z.object({ op: z.literal('recover'), ...base, token }).strict(),
  z
    .object({ op: z.literal('action'), ...base, action: move, revision: z.number().int().positive() })
    .strict(),
  z.object({ op: z.literal('issue'), ...base, kind: z.enum(['invite', 'link', 'recovery']) }).strict(),
  z.object({ op: z.literal('cancel'), ...base, kind: z.enum(['invite', 'link', 'handover']) }).strict(),
  z.object({ op: z.literal('decide'), ...base, id: uuid, accept: z.boolean() }).strict(),
  z.object({ op: z.literal('revoke'), ...base, id: uuid }).strict(),
  z.object({ op: z.literal('leave'), ...base }).strict(),
  z.object({ op: z.literal('transfer'), ...base, player: id }).strict(),
  z.object({ op: z.literal('accept'), ...base }).strict(),
  z
    .object({
      op: z.literal('push'),
      ...base,
      subscription: z
        .object({
          endpoint: z.string().max(1500).refine(validPush),
          expirationTime: z.number().nullable().optional(),
          keys: z.object({
            auth: z.string().regex(/^[\w-]{22}={0,2}$/),
            p256dh: z.string().regex(/^[\w-]{87}=?$/),
          }),
        })
        .nullable(),
    })
    .strict(),
  z.object({ op: z.literal('testPush'), ...base }).strict(),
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
const read = (raw: string) => decode<State>(raw)
function json(data: Reply, status = 200, cookie?: string, gzip = false) {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Cache-Control': 'private, no-store',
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
    (key ? 60 * 60 * 24 * 180 : 0) +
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
function label(req: Request) {
  const ua = req.headers.get('User-Agent') ?? ''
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
function snapshot(
  s: State,
  hash: string,
  rev: number,
  now: number,
  rt: Runtime,
  view: Projection = {},
): Reply {
  const d = device(s, hash)
  if (!d) {
    const request = s.requests.find((r) => r.session === hash && r.until > now)
    requireOK(request, ACCESS)
    return { waiting: { name: request.name, until: request.until, code: request.code } }
  }
  const owner = d.player === s.group.owner
  const board: Board = {
    group: boardFor(s.group, d.player, now),
    me: d.player,
    now,
    revision: rev,
    space: owner ? s.archive?.space : undefined,
    archiveBudget: owner ? rt.archiveBudget : undefined,
    latestDraw:
      s.archive?.latestDraw && now - s.archive.latestDraw.at < 9000 ? s.archive.latestDraw : undefined,
    detail: view.detail,
    pending: owner
      ? s.requests
          .filter((r) => r.until > now)
          .map(({ id, name, code, until }) => ({ id, name, code, until }))
      : [],
    devices: s.devices
      .filter((other) => other.player === d.player)
      .map(({ id, label, created, sub }) => ({ id, label, created, current: d.id === id, push: !!sub })),
    inviteUntil: owner ? s.invite?.until : undefined,
    vapid: (s.notificationKeys || rt.keys)?.publicKey,
    handover:
      s.handover && s.handover.until > now && (owner || d.player === s.handover.to)
        ? s.handover
        : undefined,
  }
  return { board, sync: view.sync }
}

async function currentView(rt: Runtime, u: URL, id: string, hash: string, at: number): Promise<Reply> {
  for (let tries = 0; tries < 6; tries++) {
    const row = await rt.store.read(id)
    requireOK(row, ACCESS)
    const s = read(row.body)
    requireOK(s.group, ACCESS)
    if (!device(s, hash)) return snapshot(s, hash, row.rev, at, rt)
    if (!s.archive) {
      // Lazy, lossless upgrade only after membership is verified. A race
      // leaves either the intact old state or exactly one archived copy.
      const delta = track(s)(row.rev + 1)
      await rt.store.save(id, row.rev, encode(s), delta)
      continue
    }
    const view = await loadView(rt.store, s, u, row.rev, at)
    // Refuse a torn view, including when this device has just been revoked.
    if ((await rt.store.revision(id)) !== row.rev) continue
    return snapshot(s, hash, row.rev, at, rt, view)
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

async function notificationKeys(subject: string): Promise<Keys> {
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
  const key = secret(),
    session = await sessionHash(rt, key),
    me = uid(),
    id = uid()
  const g = initial(id, a.data.name, { id: me, name: a.data.admin }, a.data.settings)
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
      rt.singleInstall && !rt.keys ? await notificationKeys(new URL(req.url).origin) : undefined,
    privateKey: await crypto.subtle.exportKey('jwk', pair.privateKey),
    recovery: await digest(recovery),
  }
  requireOK(
    await rt.store.insert(id, encode(s), bootstrap),
    'This setup link was already used. Try a device or recovery link.',
  )
  return json(
    { ...snapshot(s, session, 1, at, rt), token: { kind: 'recovery', value: recovery } },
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
async function pushNotices(s: State, oldest: string | undefined, keys: Keys) {
  const list = s.group.notices
  const index = list.findIndex((n) => n.id === oldest)
  for (const n of list.slice(0, index < 0 ? list.length : index)) {
    const jobs = s.devices.filter((d) => d.sub && (!n.audience || n.audience.includes(d.player)))
    for (let i = 0; i < jobs.length; i += 4)
      await Promise.allSettled(jobs.slice(i, i + 4).map((d) => sendPush(d.sub!, n, s.group.id, keys)))
  }
}
async function update(
  req: Request,
  rt: Runtime,
  a: Exclude<Op, { op: 'create' | 'verifySetup' }>,
  current: string,
  at: number,
) {
  const id = a.group
  const paged = incremental(new URL(req.url))
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await rt.store.read(id)
    requireOK(row, ACCESS)
    let hash = current,
      set: string | undefined
    const s = read(row.body),
      g = s.group
    requireOK(g, ACCESS)
    let initialBytes = s.archive && archiveSize(s.archive.space)
    const keys = s.notificationKeys || rt.keys
    const before = g.notices[0]?.id
    s.requests = s.requests.filter((r) => r.until > at)
    const d = device(s, hash)
    let reply: Reply = {}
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
        requireOK(active(g).length < g.settings.capacity, 'This squad is full.')
        requireOK(
          !s.requests.some((r) => r.session === current),
          'You already have a request awaiting approval.',
        )
        requireOK(
          s.requests.length < 32 &&
            freeName(g, a.name) &&
            !s.requests.some((p) => p.name.toLowerCase() === a.name.toLowerCase()),
          'Choose another nickname or ask the organiser to review pending requests.',
        )
        const code = Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) => n % 10).join('')
        s.requests.push({
          id: uid(),
          session: hash,
          name: a.name,
          code,
          label: label(req),
          until: Math.min(s.invite!.until, at + 24 * HOUR),
        })
        notify(
          g,
          'Join request',
          message('{0} requested a place. Check their code before approving.', a.name),
          at,
          undefined,
          [g.owner],
        )
      } else {
        const recovery = a.op === 'recover'
        const linked = Object.values(s.links || {}).find((l) => allowed(l, proof, at))?.player
        requireOK(recovery ? compare(s.recovery, proof) : linked, ACCESS)
        const me = recovery ? g.owner : linked!
        requireOK(player(g, me) && !player(g, me)?.retired, ACCESS)
        if (recovery) {
          s.devices = s.devices.filter((other) => other.player !== g.owner)
          const k = secret()
          s.recovery = await digest(k)
          reply.token = { kind: 'recovery', value: k }
          delete s.handover
          delete s.invite
          s.requests = []
        }
        requireOK(
          s.devices.filter((other) => other.player === me).length < 8,
          'Sign out an old device before linking another.',
        )
        if (s.links) delete s.links[me]
        s.devices.push({ id: uid(), label: label(req), created: at, hash, player: me })
        notify(
          g,
          'A new device joined',
          message('{0} is linked to your profile.', label(req)),
          at,
          undefined,
          [me],
        )
      }
    } else if (a.op === 'leave') {
      s.devices = s.devices.filter((x) => x.hash !== hash)
      s.requests = s.requests.filter((x) => x.session !== hash)
      if (!d && s.requests.length === read(row.body).requests.length)
        return json({ signedOut: true }, 200, cookie(id, '', rt))
      set = cookie(id, '', rt)
      reply.signedOut = true
    } else {
      requireOK(d, ACCESS)
      const me = d.player
      const owner = () => requireOK(g.owner === me, 'Only the organiser can do that.')
      switch (a.op) {
        case 'action': {
          if (
            [
              'lock',
              'pair',
              'score',
              'order',
              'remove',
              'edit',
              'prefs',
              'style',
              'history',
              'retire',
              'cup',
              'closeCup',
            ].includes(a.action.type) &&
            a.revision !== row.rev
          )
            return json(
              {
                error: 'Someone made a change. Check the updated details and try again.',
                errorCode: 'conflict',
              },
              409,
            )
          if (initialBytes === undefined && rt.archiveBudget) {
            // Measure a legacy squad before its first write without mutating
            // the pending upgrade. A refused upload leaves the old row intact.
            const prior: { group: Group; archive?: Archive } = { group: g }
            track(prior)(row.rev)
            initialBytes = archiveSize(prior.archive!.space)
          }
          const turns = s.archive ? await loadForChange(rt.store, g, a.action, at) : undefined
          collect = track(s, a.action)
          const result = change(g, me, a.action, at, turns)
          reply.game = result.game
          reply.importBatch = result.importBatch
          reply.drawId = result.draw?.id
          if (a.action.type === 'retire') {
            const retired = a.action.player
            s.devices = s.devices.filter((d) => d.player !== retired)
            if (s.handover?.to === retired) delete s.handover
            if (s.links) delete s.links[retired]
          }
          await signNew(s)
          break
        }
        case 'issue': {
          const key = secret()
          const digestKey = await digest(key)
          if (a.kind === 'recovery') {
            owner()
            s.recovery = digestKey
            reply.token = { kind: 'recovery', value: key }
            break
          }
          const until = at + (a.kind === 'invite' ? 48 * HOUR : 10 * 60_000)
          if (a.kind === 'invite') {
            owner()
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
              active(g).length < g.settings.capacity && freeName(g, r.name),
              'No place available for this player.',
            )
            if (g.styleAt && g.settings.photos) {
              await loadStyle(rt.store, g)
              collect = track(s)
            }
            const p = uid()
            g.players.push({ id: p, name: r.name })
            assignStarters(g, p)
            g.order.push(p)
            s.devices.push({ id: uid(), player: p, label: r.label, created: at, hash: r.session })
            notify(
              g,
              message('{0} joined', r.name),
              message('The squad has {0} active members.', active(g).length),
              at,
            )
          }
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
          g.owner = me
          if (g.styleAt) g.styleAt = row.rev + 1
          delete s.handover
          delete s.invite
          delete s.links
          s.requests = []
          const k = secret()
          s.recovery = await digest(k)
          reply.token = { kind: 'recovery', value: k }
          notify(g, 'New organiser', message('{0} took over from {1}.', name(g, me), name(g, old)), at)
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
          d.sub = a.subscription as PushSubscription
          break
        }
        case 'testPush':
          requireOK(d.sub && keys, 'Enable alerts first.')
          return json({
            sent: await sendPush(
              d.sub,
              { title: 'Your test alert arrived', body: '', at, id: uid(), read: [] },
              id,
              keys,
            ).catch(() => false),
          })
        case 'delete':
          owner()
          requireOK(a.confirm === g.name, 'Enter the exact squad name to confirm.')
          if (
            await rt.store.save(id, row.rev, JSON.stringify({ deleted: true }), {
              ...changes(),
              destroy: true,
            })
          )
            return json({ signedOut: true }, 200, cookie(id, '', rt))
          return json({ error: 'Squad changed. Check again before deleting.' }, 409)
      }
    }
    const delta = collect(row.rev + 1)
    // Older installed clients expect the entire squad in the response.
    // Prompt them to reload before committing a change they cannot read.
    if (!paged && !reply.signedOut) checkLegacySize(s.archive!.space)
    if (a.op === 'action' && initialBytes !== undefined)
      reserveSpace(rt.archiveBudget, initialBytes, s.archive!.space, a.action)
    if (!(await rt.store.save(id, row.rev, encode(s), delta))) continue
    if (keys && before !== g.notices[0]?.id) {
      const p = pushNotices(s, before, keys)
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
  return json({ error: 'Another player is saving. Please retry.' }, 409)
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
          const s = read(row.body)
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
        return json({ lobby: { operator: !!rt.operator, groups, installation } })
      }
      const id = u.searchParams.get('group')!,
        key = all.get(id)
      requireOK(key, ACCESS)
      const hash = await sessionHash(rt, key)
      const row = await rt.store.read(id)
      requireOK(row, ACCESS)
      const s = read(row.body)
      requireOK(s.group, ACCESS)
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
      if (u.searchParams.get('wait') === '1' && row.rev === Number(u.searchParams.get('rev'))) {
        requireOK(device(s, hash), ACCESS)
        // One short GET per connected device. Pause on the client while hidden.
        for (let i = 0; i < 12; i++) {
          if (req.signal.aborted) return json({ unchanged: true })
          await new Promise((r) => setTimeout(r, 850))
          if ((await rt.store.revision(id)) !== row.rev) break
          if (i === 11) return json({ unchanged: true })
        }
      }
      const result = await currentView(rt, u, id, hash, now())
      return json(result, result.error ? 409 : 200, undefined, rt.gzip)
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
      const s = read(row.body)
      requireOK(s.group && device(s, await sessionHash(rt, key))?.player === s.group.owner, ACCESS)
    }
    const data = await parse(req, bodyLimit(u))
    if (!data.success)
      return json({ error: 'Check the fields and try again.', errorCode: 'invalid' }, 400)
    const a = data.data,
      at = now()
    if (kit !== null)
      requireOK(a.op === 'action' && a.action.type === 'style' && a.group === kit, 'Invalid request.')
    const gate = ['verifySetup', 'create', 'join', 'device', 'recover', 'testPush'].includes(a.op)
    const bucket = await digest(
      [gate ? 'access' : 'write', rt.ip || 'local', Math.floor(at / 60000)].join(':'),
    )
    if ((await rt.store.limit(bucket, at + 60_000, at)) > (gate ? 30 : 350))
      return json({ error: 'Lots of requests. Try again in a minute.' }, 429)
    if (a.op === 'verifySetup') {
      requireOK(rt.singleInstall, 'Use a private setup link on this host.')
      await verifySetup(rt, a.setup)
      return json({ verified: true })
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
