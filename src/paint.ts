import type { GameSlot } from '../shared/windows'
import { shift } from '../shared/model'

export const dayOffset = (iso: string) => (new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7
// Anchor both mouse drags and keyboard ranges on the first day. Never use
// elapsed hours to count calendar days across a change of clocks.
export function editRange(anchor: string, edge: string): [string, string] {
  return edge < anchor
    ? [edge < shift(anchor, -30) ? shift(anchor, -30) : edge, anchor]
    : [anchor, edge > shift(anchor, 30) ? shift(anchor, 30) : edge]
}
export function sweepSlots(allowed: string[], before: string[], touched: string[], add: boolean) {
  const set = new Set(before)
  for (const key of touched)
    if (add) set.add(key)
    else set.delete(key)
  return allowed.filter((key) => set.has(key))
}
export function tentativeVotes(source: GameSlot[], me: string, mine: string[]) {
  const active = new Set(mine)
  const slots = source.map((slot) => {
    const players = slot.players.filter((id) => id !== me)
    if (active.has(slot.key)) players.unshift(me)
    return { ...slot, players }
  })
  const best = slots
    .filter((s) => s.players.length)
    .sort(
      (a, b) =>
        b.players.length - a.players.length || Number(active.has(b.key)) - Number(active.has(a.key)),
    )
  return { slots, best }
}
export function chooseCandidate(best: GameSlot[], chosen?: string): GameSlot | undefined {
  return best.find((s) => s.key === chosen) ?? best[0]
}
