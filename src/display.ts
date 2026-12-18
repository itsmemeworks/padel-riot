import { locale, tr } from './language'
import * as model from '../shared/model.js'
import type { Game, Group, ID, Notice } from '../shared/model.js'

// Keep storage, imports and draw signatures independent of the viewer's
// language. Dates here are the same calendar day for the entire squad.
export * from '../shared/model.js'
export const pretty = (s: string, long = false) => model.pretty(s, long, locale())
export const clockLabel = (t: number, timeZone = model.zone) => model.clockLabel(t, locale(), timeZone)
export const name = (g: Group, id: ID) =>
  model.player(g, id)?.name ?? (id ? tr('Former player') : tr('Open spot'))
export const names = (g: Group, list: ID[], separator = ' & ') =>
  list.map((p) => name(g, p)).join(separator)
export const courtLabel = (g: Group, m: Game) =>
  g.id === 'sample' && /^Court [1-4]$/.test(m.court) ? tr('Court {0}', m.court.slice(-1)) : m.court

export function noticeText(n: Notice, field: 'title' | 'body') {
  const message = n.copy?.[field]
  if (!message) return tr(n[field])
  return tr(message.key, ...message.values.map((v) => (typeof v === 'object' ? pretty(v.day) : v)))
}
