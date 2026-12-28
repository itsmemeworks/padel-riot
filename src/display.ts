import { locale, tr } from './language'
import * as model from '../shared/model.js'
import type { Game, Group, ID, Notice } from '../shared/model.js'

// Keep storage, imports and draw signatures independent of the viewer's
// language. Dates here are the same calendar day for the entire squad.
export * from '../shared/model.js'
// A second proposal suspends the clock. Neither side has won until the review closes.
export function hasTwoScores(m: Game, now: number) {
  return !!(m.score && m.review?.change && !model.confirmed(m, now))
}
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
export function sameZone(timeZone = model.zone) {
  const here = model.deviceZone()
  return here === timeZone || (model.ukZone(timeZone) && model.ukZone(here))
}
const localClock = (value: string) =>
  value.replace(/^(\d\d:\d\d) · (?:London|UK time)(?= \(|$)/, (_, time) =>
    sameZone() ? time : time + ' · ' + tr('UK time'),
  )
export function startLabel(b: model.CourtTime & { starts?: number }) {
  if (!sameZone(b.timeZone)) return localClock(model.startLabel(b))
  // Even locals need to distinguish the two occurrences of a repeated hour.
  const starts = model.possibleStarts(b)
  return starts.length === 2
    ? b.time + ' (' + model.utcLabel(b.starts ?? starts[b.later ? 1 : 0], b.timeZone) + ')'
    : b.time
}
export const pretty = (s: string, long = false) => model.pretty(s, long, locale())
export const clockLabel = (t: number, timeZone = model.zone) => model.clockLabel(t, locale(), timeZone)
export const name = (g: Group, id: ID) =>
  model.player(g, id)?.courtName ??
  model.player(g, id)?.name ??
  (id ? tr('Former player') : tr('Open spot'))
export const names = (g: Group, list: ID[], separator = ' & ') =>
  list.map((p) => name(g, p)).join(separator)
// Court numbers are stored without a language so they still match imports.
// Name the court at display time and keep named courts exactly as supplied.
export function courtName(value = '') {
  const number = value.trim().match(/^(?:Court\s+)?(\d+[a-z]?)$/i)?.[1]
  return number ? tr('Court {0}', number) : value
}
export const courtLabel = (_g: Group, m: Game) =>
  [m.court, m.secondCourt]
    .filter(Boolean)
    .map((value) => courtName(value))
    .join(' + ')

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
