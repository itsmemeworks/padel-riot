import { pairs } from '../shared/rotation'
export function swap(order: string[], from: string, to: string) {
  if (from === to || !order.includes(from) || !order.includes(to)) return order
  return order.map((id) => (id === from ? to : id === to ? from : id))
}
// The wire format only chooses the first player's partner. Don't trust an
// order assembled on an old line-up after a replacement.
export function oppositePair(slots: string[], order: string[]) {
  if (
    slots.length !== 4 ||
    order.length !== 4 ||
    new Set(order).size !== 4 ||
    !slots.every((id) => id && order.includes(id))
  )
    return
  return pairs(slots).find((option) => option[1] === order[order.indexOf(slots[0]) ^ 1])
}
