import { digest, handle, type Runtime } from './api.js'
import type { Board } from '../shared/model.js'
import { version, protocol } from '../shared/release.js'
import { boardFor, change } from '../shared/play.js'
import { verifyRecords, cupLength } from '../shared/rotation.js'
import type { Reply } from '../shared/protocol.js'
import { makeDemo, simulateCup } from '../shared/demo.js'
import { view } from './mobile-view.js'
export { view }

const responseHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
}
export const respond = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: responseHeaders })
// Self-hosting keeps the existing operator / single-use setup gate. This endpoint
// advertises transport compatibility only. No player information or credentials
// are needed to check a host, and a private host can never enable store checkout.
export async function localAPI(req: Request, rt: Runtime): Promise<Response> {
  const u = new URL(req.url)
  switch (u.pathname) {
    case '/api/riot':
      return handle(req, rt)
    case '/api/mobile':
      return mobile(req, rt)
    case '/api/demo':
      if (req.method === 'GET') return demoResponse(rt, u.searchParams)
      break
    case '/api/config':
      if (req.method === 'GET')
        return respond({
          edition: 'self-hosted',
          api: protocol,
          version,
          billing: 'none',
          purchaseEnabled: false,
          registration:
            rt.singleInstall && (await rt.store.occupied())
              ? 'claimed'
              : rt.operator
                ? 'open'
                : rt.setupHash
                  ? 'setup'
                  : 'missing',
        })
      break
    default:
      return respond({ error: 'Unknown route.' }, 404)
  }
  return respond({ error: 'Use GET.' }, 405)
}

// Report verification for the open match only. Missing evidence is not a failed check.
export async function checkPickChain(board: Board) {
  const match = board.group.games.find((g) => g.id === board.detail && !g.cancelled)
  if (!match?.records.length || board.group.id === 'sample') return
  return !!board.group.publicKey && (await verifyRecords(match.records, board.group.publicKey))
}

function demoOptions(query?: URLSearchParams) {
  const requested = query?.get('players') ?? ''
  // A six-person demo remains the default for clients without the size picker.
  const size = /^(?:[4-9]|1[0-6])$/.test(requested) ? Number(requested) : 6
  const cup = query?.get('cup')
  const format = cup === 'mini' || cup === 'full' ? cup : undefined
  const rounds = format ? Math.max(0, Math.min(48, parseInt(query?.get('rounds') ?? '0', 10) || 0)) : 0
  return { size, format, rounds } as const
}

// Only the public, synthetic response is shared. Keep at most eight combinations
// per process or Worker isolate. No URL, cookie or request object is retained.
const samples = new Map<string, string>()
let sampleMinute = -1

export async function demoResponse(rt: Pick<Runtime, 'store' | 'now' | 'ip'>, query: URLSearchParams) {
  const at = rt.now?.() ?? Date.now()
  const minute = Math.floor(at / 60_000)
  const bucket = 'demo:' + (await digest((rt.ip || 'local') + ':' + minute))
  if ((await rt.store.limit(bucket, at + 60_000, at)) > 60) {
    const limit = respond({ error: 'Lots of requests. Try again in a minute.' }, 429)
    limit.headers.set('Retry-After', String(60 - Math.floor((at % 60_000) / 1000)))
    return limit
  }
  if (sampleMinute !== minute) {
    samples.clear()
    sampleMinute = minute
  }
  const key = JSON.stringify(demoOptions(query))
  let sample = samples.get(key)
  if (!sample) {
    sample = JSON.stringify(demo(at, query))
    if (samples.size >= 8) samples.delete(samples.keys().next().value!)
    samples.set(key, sample)
  }
  return new Response(sample, { headers: { ...responseHeaders, 'Content-Type': 'application/json' } })
}

export function demo(at = Date.now(), query?: URLSearchParams) {
  const { size, format, rounds } = demoOptions(query)
  const sample = makeDemo(at, size)
  if (format) {
    change(
      sample.group,
      sample.me,
      { type: 'cup', format, title: format === 'mini' ? 'The Thursday Sprint' : 'The Thursday Cup' },
      at,
    )
    const length = cupLength(sample.group.cups[0])
    const count = Math.min(length, rounds)
    // Replay the same deterministic rounds as the sample advances. No storage.
    for (let i = 0; i < count; i++) simulateCup(sample.group, at)
  }
  sample.group = boardFor(sample.group, sample.me, at)
  // Include all 96 previous results plus up to 48 Cup matches in a 16-player Full Cup.
  return { club: { ...view(sample, 0, 144, true, true, true), demoSizes: true }, demo: true }
}
const session = /^[a-f0-9-]{36}\.[a-zA-Z0-9_-]{43}$/
export function nativeRequest(req: Request, rt: Runtime) {
  // Only the explicit native credential is accepted. Cookies sent by browsers
  // are never forwarded to an endpoint which returns a device credential.
  const u = new URL(req.url),
    platform = req.headers.get('X-Riot-Native')
  if (
    !['iOS', 'Android'].includes(platform ?? '') ||
    req.headers.get('Sec-Fetch-Site') === 'cross-site' ||
    (req.headers.has('Origin') && req.headers.get('Origin') !== u.origin)
  )
    return
  const keys = (req.headers.get('X-Riot-Devices') || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
  if (keys.length > 16 || !keys.every((s) => session.test(s))) return
  const prefix = rt.secure ? '__Host-riot-' : 'riot-'
  const headers = new Headers({
    Origin: u.origin,
    'User-Agent': 'RiotNative/' + platform,
    'Accept-Language': (req.headers.get('Accept-Language') || '').slice(0, 2),
    'X-Riot': '1',
    Cookie: keys.map((k) => prefix + k.replace('.', '=')).join('; '),
  })
  if (req.method === 'POST') {
    if (req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return
    headers.set('content-type', 'application/json')
    const condition = req.headers.get('If-Match')
    if (condition !== null) headers.set('If-Match', condition)
  }
  return headers
}

export async function mobile(req: Request, rt: Runtime) {
  if (!['POST', 'GET'].includes(req.method)) return respond({ error: 'Use GET or POST.' }, 405)
  const url = new URL(req.url),
    headers = nativeRequest(req, rt)
  if (!headers) return respond({ error: 'Reopen the Padel Riot app.' }, 403)
  const platform = req.headers.get('X-Riot-Native') === 'iOS' ? 'iOS' : 'Android'
  rt = { ...rt, nativePlatform: platform }
  const u = new URL('/api/riot', url)
  u.searchParams.set('sync', '2')
  if (req.method === 'POST') {
    if (url.searchParams.has('kit')) u.searchParams.set('kit', url.searchParams.get('kit')!)
    const init: RequestInit & { duplex: 'half' } = {
      method: 'POST',
      headers,
      body: req.body,
      signal: req.signal,
      duplex: 'half',
    }
    const res = await handle(new Request(u, init), rt)
    const v = (await res.json()) as Reply
    const key = res.headers.get('Set-Cookie')?.match(/^(?:__Host-)?riot-([a-f0-9-]{36})=([\w-]{43});/)
    // The full board is fetched via GET after mutations, including activation.
    const { board, ...rest } = v
    return respond(
      { ...rest, device: key ? key[1] + '.' + key[2] : undefined, group: key?.[1] ?? board?.group.id },
      res.status,
    )
  }
  if (url.searchParams.has('kitAt')) {
    u.searchParams.set('group', url.searchParams.get('group') ?? '')
    u.searchParams.set('kitAt', url.searchParams.get('kitAt')!)
    return handle(new Request(u, { headers, signal: req.signal }), rt)
  }
  if (url.searchParams.has('audio')) {
    u.searchParams.set('group', url.searchParams.get('group') ?? '')
    u.searchParams.set('audio', url.searchParams.get('audio')!)
    return handle(new Request(u, { headers, signal: req.signal }), rt)
  }
  for (const param of ['group', 'focus', 'wait', 'rev', 'wake', 'stats', 'lens'])
    if (url.searchParams.has(param)) u.searchParams.set(param, url.searchParams.get(param)!)
  const page = Math.max(0, Math.min(999, parseInt(url.searchParams.get('page') ?? '0', 10) || 0))
  return handle(new Request(u, { headers, signal: req.signal }), {
    ...rt,
    renderNative: async (board) =>
      respond({
        club: {
          nativeAlerts: !!rt.alerts?.available(platform),
          checkedPick: board.detail,
          checkedPicks: url.searchParams.get('lens') === '1' ? await checkPickChain(board) : undefined,
          ...view(
            board,
            page,
            24,
            url.searchParams.get('stats') === '1',
            url.searchParams.get('lens') === '1',
            url.searchParams.get('results') === '1',
            url.searchParams.get('cupView') ?? undefined,
          ),
        },
      }),
  })
}
