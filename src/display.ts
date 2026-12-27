import { locale, tr } from './language'
import * as model from '../shared/model.js'
import type { Game, Group, ID, Notice } from '../shared/model.js'

// Keep storage, imports and draw signatures independent of the viewer's
// language. Dates here are the same calendar day for the entire squad.
export * from '../shared/model.js'
// Keep each set beside the same two players when the second pair won.
// Review choices and corrections continue to use the original court order.
export function finalResult(slots: ID[], score: model.Score) {
  return {
    score: model.winnerFirst(score),
    slots: model.counts(score).winner === 1 ? [...slots.slice(2), ...slots.slice(0, 2)] : slots,
  }
}
export const city = (timeZone = model.zone) =>
  model.ukZone(timeZone) ? tr('UK time') : model.city(timeZone)
const localClock = (value: string) =>
  value.replace(/^(\d\d:\d\d · )(?:London|UK time)(?= \(|$)/, (_, prefix) => prefix + tr('UK time'))
export const startLabel = (b: model.CourtTime & { starts?: number }) => localClock(model.startLabel(b))
export const pretty = (s: string, long = false) => model.pretty(s, long, locale())
export const clockLabel = (t: number, timeZone = model.zone) => model.clockLabel(t, locale(), timeZone)
export const name = (g: Group, id: ID) =>
  model.player(g, id)?.courtName ??
  model.player(g, id)?.name ??
  (id ? tr('Former player') : tr('Open spot'))
export const names = (g: Group, list: ID[], separator = ' & ') =>
  list.map((p) => name(g, p)).join(separator)
export const courtLabel = (g: Group, m: Game) =>
  m.secondCourt
    ? m.court + ' + ' + m.secondCourt
    : g.id === 'sample' && /^Court [1-4]$/.test(m.court)
      ? tr('Court {0}', m.court.slice(-1))
      : m.court

export function noticeText(n: Notice, field: 'title' | 'body') {
  const message = n.copy?.[field]
  if (!message) return tr(n[field])
  return tr(
    message.key,
    ...message.values.map((v) =>
      typeof v === 'object' ? pretty(v.day) : typeof v === 'string' ? localClock(v) : v,
    ),
  )
}
