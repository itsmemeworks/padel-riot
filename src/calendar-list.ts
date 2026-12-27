import {
  confirmed,
  counts,
  hasFour,
  localTime,
  shift,
  type Game,
  type Poll,
  type Group,
  type AvailabilityPoll,
} from '../shared/model'
import { openPolls } from '../shared/schedule'
import { openWindows } from '../shared/windows'
import { findScores, type ScoreOrder, type ScoreView } from '../shared/results'

export type Ticket = { id: string; day: string; time: string } & (
  | { kind: 'match'; game: Game }
  | { kind: 'times'; times: AvailabilityPoll }
  | { kind: 'ask'; poll: Poll }
)

// A single date-range poll fits the guided first night. As soon as there
// are two, leave both reachable through the full calendar.
export function guidesFirstMatch(g: Group, now: number, path: string) {
  if (g.games.some((m) => !m.cancelled)) return false
  const feed = nightsFor(g, now)
  return !feed.length || (feed.length === 1 && feed[0].kind === 'times' && !path.includes('all'))
}

export function nightsFor(g: Group, now: number) {
  const items: Ticket[] = []
  for (const game of g.games)
    if (!game.cancelled && (!game.score || !confirmed(game, now)))
      items.push({ kind: 'match', id: game.id, game, day: game.day, time: game.time })
  for (const poll of openPolls(g, now))
    items.push({ kind: 'ask', id: poll.id, poll, day: poll.day, time: poll.time })
  for (const times of openWindows(g, now))
    items.push({ kind: 'times', id: times.id, times, day: times.from, time: '' })
  const order = (t: Ticket) => (t.kind === 'match' && t.game.score ? 0 : 1)
  return items.sort(
    (a, b) =>
      order(a) - order(b) ||
      a.day.localeCompare(b.day) ||
      a.time.localeCompare(b.time) ||
      a.id.localeCompare(b.id),
  )
}

const orders: ScoreOrder[] = ['newest', 'oldest', 'closest', 'most']
const states: ScoreView[] = ['confirmed', 'review', 'all', 'correction', 'imported']
const questions = ['all', 'mine', 'won', 'lost', 'with'] as const
export type Filters = {
  year: string
  people: string[]
  venue: string
  view: ScoreView
  order: ScoreOrder
  quick: (typeof questions)[number]
  partner: string
  query: string
  batch?: string
}
export const emptyFilters: Filters = {
  year: 'all',
  people: [],
  venue: '',
  view: 'confirmed',
  order: 'newest',
  quick: 'all',
  partner: '',
  query: '',
}
export function filterCount(f: Filters) {
  return (
    f.people.length +
    Number(f.year !== 'all') +
    Number(!!f.venue) +
    Number(f.view !== 'confirmed') +
    Number(f.order !== 'newest')
  )
}
// Club names and typed searches are private. Only opaque member IDs, route flags,
// and a stable choice derived from a match ID can travel in the fragment.
export function courts(g: Group) {
  const choices = new Map<string, string>()
  for (const m of g.games)
    if (m.venue && !m.cancelled && m.score && hasFour(m) && m.id < (choices.get(m.venue) ?? '\uffff'))
      choices.set(m.venue, m.id)
  return choices
}
export function resultAddress(g: Group, f: Filters, filter = false) {
  const params = new URLSearchParams()
  for (const key of ['view', 'order', 'quick', 'year', 'partner', 'batch'] as const)
    if (f[key] && f[key] !== emptyFilters[key]) params.set(key, f[key]!)
  for (const id of f.people) params.append('p', id)
  const at = f.venue && courts(g).get(f.venue)
  if (at) params.set('at', at)
  return 'matches/results' + (filter ? '/filter' : '') + (params.size ? '/?' + params : '')
}
export function readFilters(g: Group, path: string): Filters {
  const [route, url] = path.split('?')
  // Continue to honour historical import links and saved single-player views.
  const [, , oldYear, oldPerson, oldOrder, , oldBatch] = route.split('/')
  const q = new URLSearchParams(url)
  const year = q.get('year') || oldYear
  const batch = q.get('batch') || oldBatch
  const ids = new Set(g.players.map((p) => p.id))
  const people = [...new Set([...q.getAll('p'), oldPerson])].filter((id) => ids.has(id)).slice(0, 24)
  const partner = q.get('partner') || ''
  const at = q.get('at')
  return {
    ...emptyFilters,
    year: /^(\d{4}|recent)$/.test(year) ? year : 'all',
    people,
    venue: at ? (g.games.find((m) => m.id === at && !!m.score && !m.cancelled)?.venue ?? '') : '',
    batch: /^[a-f0-9-]{36}$/.test(batch) ? batch : undefined,
    view: states.find((v) => v === q.get('view')) ?? 'confirmed',
    quick: questions.find((v) => v === q.get('quick')) ?? 'all',
    partner: ids.has(partner) ? partner : '',
    order: orders.find((v) => v === (q.get('order') || oldOrder)) ?? 'newest',
  }
}
export function refine(
  source: Game[],
  f: Filters,
  me: string,
  now: number,
  zone: string | undefined,
  index: Map<string, string>,
) {
  const today = localTime(now, zone).day
  const start = shift(today, -29)
  return findScores(
    source,
    now,
    { ...f, year: f.year === 'recent' ? 'all' : f.year, who: 'all' },
    index,
  ).filter((m) => {
    if (f.year === 'recent' && (m.day < start || m.day > today)) return false
    if (f.venue && m.venue !== f.venue) return false
    if (!f.people.every((id) => m.slots.includes(id))) return false
    if (f.quick === 'all') return true
    const side = Math.floor(m.slots.indexOf(me) / 2)
    if (side < 0) return false
    if (f.quick === 'mine') return true
    if (f.quick === 'with')
      return f.partner !== me && Math.floor(m.slots.indexOf(f.partner) / 2) === side
    const win = counts(m.score!).winner
    return confirmed(m, now) && win !== -1 && (f.quick === 'won' ? win === side : win !== side)
  })
}
