import { confirmed, type Game, type Score } from '../shared/model.js'
import { scores as prefix } from './deviceEdits'

const lifetime = 7 * 86400_000
export const scope = (club: string, me: string) => prefix + club + '/' + me + '/'
export function draftKey(club: string, me: string, m: Game) {
  return scope(club, me) + [m.id, m.slots.join(','), m.review?.change?.at ?? m.review?.at ?? 0].join('/')
}
export function draft(key?: string): Score | undefined {
  if (!key) return
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return
    const { at, score } = JSON.parse(raw)
    if (
      Number.isFinite(at) &&
      Date.now() - at < lifetime &&
      typeof score?.timed === 'boolean' &&
      typeof score.tiebreak === 'boolean' &&
      Array.isArray(score.sets) &&
      score.sets.length <= 3 &&
      score.sets.length > 0 &&
      score.sets.every(
        (s: unknown) =>
          Array.isArray(s) && s.length === 2 && s.every((v) => Number.isInteger(v) && v >= 0 && v <= 99),
      )
    )
      return score
  } catch {
    /* Storage may be disabled. */
  }
  saveDraft(key)
}
export function saveDraft(key?: string, score?: Score) {
  if (!key) return true
  try {
    if (score) localStorage.setItem(key, JSON.stringify({ score, at: Date.now() }))
    else localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}
// Never restore a draft onto a replacement player, another review round or
// a different squad. The only data persisted is the set values and flags.
export function pruneDrafts(club: string, me?: string, games?: Game[], now = Date.now()) {
  try {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(prefix))
    if (!keys.length) return
    const byId = new Map(games?.map((m) => [m.id, m]))
    for (const k of keys) {
      if (!draft(k) || !k.startsWith(prefix + club + '/')) continue
      if (!me || !k.startsWith(scope(club, me))) {
        saveDraft(k)
        continue
      }
      const m = byId.get(k.slice(scope(club, me).length).split('/')[0])
      if (
        m &&
        (m.cancelled || confirmed(m, now) || !m.slots.includes(me) || k !== draftKey(club, me, m))
      )
        saveDraft(k)
    }
  } catch {
    /* Restricted web storage */
  }
}
