import type { Game, Group, Notice } from '../shared/model'
import { available, hasFour } from '../shared/model'
import { needsAgreement, needsScore, turn } from './stage'
import { needsLineup } from '../shared/rotation'

export type NightMail = { id: string; match?: Game; updates: Notice[] }
export function letters(g: Group, requests: ReadonlySet<string>) {
  const nights = new Map<string, NightMail>(),
    squad: Notice[] = []
  const fixtures = new Map(g.games.map((m) => [m.id, m]))
  // Notices are newest first. Two different changes often share a timestamp.
  for (const n of g.notices.slice(0, 90)) {
    if (requests.has(n.id)) continue
    if (!n.game) {
      squad.push(n)
      continue
    }
    if (!nights.has(n.game)) nights.set(n.game, { id: n.game, match: fixtures.get(n.game), updates: [] })
    nights.get(n.game)!.updates.push(n)
  }
  return { nights: [...nights.values()], squad }
}
export type NeedsReturn = ReturnType<typeof ticketAction>
export function ticketAction(g: Group, m: Game, me: string, now: number) {
  if (m.cancelled) return 'gone'
  const reserve = turn(m, me, now)
  if (reserve) return reserve.swap ? 'swap' : 'reserve'
  if (needsAgreement(m, me, now)) return 'agree'
  if (needsScore(g, m, me, now)) return needsLineup(g, m, now) ? 'lineup' : 'score'
  if (m.score || now >= m.starts) return 'open'
  const cap = m.secondCourt ? 8 : 4
  if (!m.slots.length) {
    const yes = available(g, m).length
    if (yes >= cap && (me === g.owner || me === m.by || m.answers[me] === true))
      return yes > cap ? 'rest' : cap === 8 ? 'eight' : 'four'
  } else if (!m.paired && hasFour(m) && (me === g.owner || me === m.by || m.slots.includes(me)))
    return 'teams'
  return m.answers[me] === undefined && !m.slots.includes(me) ? 'answer' : 'open'
}
