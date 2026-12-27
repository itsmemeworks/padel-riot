import { confirmed, type Game, type Group, type ID } from './model.js'
import { currentCup } from './rotation.js'

// Counts, never a second copy of anybody's messages or photos. Only use on
// a complete, authorised organiser view, before the native recent-games cut.
export function ruleTotals(g: Group, pending: { hasPhoto?: boolean }[] = []) {
  let messages = 0,
    threads = 0
  for (const m of g.games) {
    const count = m.messageCount ?? m.messages?.length ?? 0
    if (count) threads++
    messages += count
  }
  return {
    messages,
    threads,
    photos: g.players.filter((p) => !!p.photo).length,
    starters: g.style?.starters.length ?? 0,
    requests: pending.filter((q) => q.hasPhoto).length,
  }
}
export function removalBlock(g: Group, at: number, id: ID) {
  const cup = currentCup(g, at)
  if (cup?.roster.includes(id)) return { kind: 'cup' as const, id: cup.id, label: cup.title }
  const game = g.games.find((m) => !m.cancelled && m.score && !confirmed(m, at) && m.slots.includes(id))
  if (game) return { kind: 'score' as const, id: game.id, label: game.day }
}
export function yearInMatches(games: Pick<Game, 'day'>[], year: string) {
  const months = Array<number>(12).fill(0)
  for (const m of games) if (m.day.startsWith(year + '-')) months[Number(m.day.slice(5, 7)) - 1]++
  return months
}
export function movePlace(list: ID[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const copy = list.slice()
  copy.splice(to, 0, ...copy.splice(from, 1))
  return copy
}

// A phone gets a page of old matches, so never count, test for a disputed
// score, or infer the order from the people in that page. Fields are derived
// from the same board the organiser has in the browser and never written back.
export function operations(g: Group, at: number, pending: { hasPhoto?: boolean }[]) {
  const resolved = g.games.filter((m) => confirmed(m, at))
  const years = [...new Set(resolved.map((m) => m.day.slice(0, 4)))].sort().reverse()
  return {
    ...ruleTotals(g, pending),
    order: g.order,
    matches: g.games.filter((m) => !m.cancelled).length,
    months: years.map((year) => ({ year, counts: yearInMatches(resolved, year) })),
    blocks: Object.fromEntries(
      g.order.flatMap((id) => {
        const block = removalBlock(g, at, id)
        return block ? [[id, block]] : []
      }),
    ),
  }
}

export function reviewIsCurrent(
  sample: { revision: number; cutoff: number },
  revision: number,
  now: number,
  days: number,
) {
  // A local clock can lead or trail the host. Reject previews of a different
  // period in either direction. The host rechecks its own exact cutoff on save.
  return revision === sample.revision && Math.abs(now - sample.cutoff - days * 86400000) <= 300000
}
