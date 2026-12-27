import { z } from 'zod'
import { active, type Group } from '../shared/model.js'
import type { Store } from './store.js'

// The self-host collector has exactly one destination. An organiser cannot
// supply a URL, and this module never sees browser cookies or invite links.
export const collector = 'https://cloud.padelriot.app/api/counts'
export const dayMs = 86400000
export const epochDay = (at: number) => Math.floor(at / dayMs)
export const categories = [
  'create',
  'invite',
  'join',
  'approveJoin',
  'rejectJoin',
  'four',
  'device',
  'recover',
  'retire',
  'transfer',
  'book',
  'ask',
  'vote',
  'playtomic',
  'answer',
  'standby',
  'acceptReserve',
  'swap',
  'confirmSwap',
  'lock',
  'pair',
  'predict',
  'score',
  'approve',
  'suggest',
  'history',
  'post',
  'react',
  'cup',
  'closeCup',
  'style',
  'alerts',
  'profile',
  'prefs',
  'web',
  'ios',
  'android',
] as const
export type Category = (typeof categories)[number]
const number = z.number().int().min(0).max(10_000_000)
const counts = z.partialRecord(z.enum(categories), number)
const channel = z.enum(['web', 'ios', 'android'])
const language = z.enum(['en', 'es', 'it', 'fr', 'pt', 'nl', 'de', 'sv', 'da', 'fi', 'other'])
const map = z
  .object({
    since: number,
    platform: channel,
    language,
    totals: counts,
    days: z.array(z.object({ day: number, counts }).strict()).max(90),
    players: z.number().int().min(1).max(16),
    places: z.number().int().min(4).max(16),
    devices: z.number().int().min(0).max(128),
    alerts: z.number().int().min(0).max(128),
    chat: z.boolean(),
    photos: z.boolean(),
  })
  .strict()
export const reportSchema = z
  .object({
    version: z.literal(1),
    revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    data: map
      .extend({ matches: number, confirmed: number, visits: z.number().int().min(0).max(2).optional() })
      .strict()
      .nullable(),
  })
  .strict()
export type Usage = z.infer<typeof map> & { fromDemo?: true }
export type Report = z.infer<typeof reportSchema>
export type Sender = (token: string, report: Report) => Promise<void>
export type Sample = { usage?: Usage; reporting?: { token: string; sentAt: number } }
export const platform = (name?: string) =>
  name === 'iOS' ? 'ios' : name === 'Android' ? 'android' : 'web'
export function locale(value: string | null) {
  const candidate = language.safeParse(value?.slice(0, 2).toLowerCase())
  return candidate.success ? candidate.data : ('other' as const)
}
type Context = Sample & { group: Group; devices: { sub?: unknown; native?: unknown }[] }
export function record(
  s: Context,
  at: number,
  via: string | undefined,
  lang: string | null,
  event?: Category,
  imported = false,
) {
  const day = epochDay(at),
    origin = platform(via)
  const u: Usage = (s.usage ??= {
    since: day,
    platform: origin,
    language: locale(lang),
    totals: {},
    days: [],
    players: 1,
    places: 4,
    devices: 0,
    alerts: 0,
    chat: false,
    photos: false,
  })
  const previous = u.players
  u.players = active(s.group).length
  u.places = s.group.settings.capacity
  u.devices = s.devices.length
  u.alerts = s.devices.filter((d) => d.native || d.sub).length
  u.chat = s.group.settings.chat
  u.photos = s.group.settings.photos
  u.days = u.days.filter((row) => row.day > day - 90 && row.day <= day)
  if (!event) return
  if (u.days.at(-1)?.day !== day) u.days.push({ day, counts: {} })
  const bump = (key: Category) => {
    for (const target of [u.totals, u.days.at(-1)!.counts])
      target[key] = Math.min(10_000_000, (target[key] || 0) + 1)
  }
  bump(origin)
  bump(event)
  if (previous < 4 && u.players >= 4 && !u.totals.four) bump('four')
  if (imported) bump('playtomic')
}
export function sendCounts(send: typeof fetch = fetch): Sender {
  return async (token, report) => {
    const response = await send(collector, {
      method: 'POST',
      // Workers supports manual mode. Reject every redirect via response.ok.
      redirect: 'manual',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(4500),
      headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(reportSchema.parse(report)),
    })
    if (!response.ok) throw Error('Usage report failed.')
  }
}
// Only queue once the revision is durable. Most chat and reaction activity
// travels together with the next hourly report. A newer snapshot supersedes
// a lost or out-of-order delivery. Disabling sends a deletion request only.
export function prepareCounts(
  s: Sample,
  rt: { reportUsage?: Sender; store: Store; defer?: (work: Promise<unknown>) => void },
  id: string,
  rev: number,
  at: number,
  force = false,
  forget?: string,
) {
  const send = rt.reportUsage,
    key = forget || s.reporting?.token,
    usage = s.usage
  if (!send || !key) return
  if (!forget) {
    if (!s.reporting || !usage || (!force && at - s.reporting.sentAt < 3600000)) return
    s.reporting.sentAt = at
  }
  return () => {
    const job = (async () => {
      if (forget) return send(key, { version: 1, revision: rev, data: null })
      const total = await rt.store.usage(id, at, key)
      if (!total || total.rev < rev) return
      const latest = map.parse(JSON.parse(total.counts))
      return send(key, {
        version: 1,
        revision: total.rev,
        data: { ...latest, matches: total.matches, confirmed: total.confirmed, visits: total.visits },
      })
    })().catch(() => {})
    if (rt.defer) rt.defer(job)
    else return job
  }
}
