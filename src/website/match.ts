// One evening shared by the whole page and both phones: the night picked,
// who's free, who sits out, the pairs, the bench's call and the score.
import { useSyncExternalStore } from 'react'
import { tr } from '../language'
import type { Name, SetScore, Teams } from './league'

/** Sample lines hold a copy key and what fills its slots. Whatever a visitor types is kept as typed. */
export type Line = {
  id: number
  by: Name
  text: string
  typed?: boolean
  args?: (string | number)[]
}
export type Evening = {
  /** Index into the poll: day 0–3 (Thursday first), part 0–2 (morning first). */
  slot: [day: number, part: number]
  yes: Name[]
  bench: Name[]
  four: Name[]
  teams: Teams
  sets: SetScore[]
  chat: Line[]
}

let count = 0
const line = (by: Name, text: string, typed = false): Line => ({ id: count++, by, text, typed })
const start = (): Evening => ({
  slot: [1, 2],
  yes: ['maya', 'jay', 'finn', 'zoe', 'liv'],
  bench: ['maya'],
  four: ['jay', 'liv', 'finn', 'zoe'],
  teams: [
    ['jay', 'liv'],
    ['finn', 'zoe'],
  ],
  sets: [
    [6, 3],
    [4, 6],
    [7, 5],
  ],
  chat: [
    line('jay', 'I’ve checked my actual calendar.'),
    line('zoe', 'Can someone pick me up?'),
    line('finn', 'I’m better on the left, just so we all know.'),
  ],
})
let evening = start()
const readers = new Set<() => void>()
const heard = new Set<(line: Line) => void>()
const subscribe = (f: () => void) => {
  readers.add(f)
  return () => {
    readers.delete(f)
  }
}
export const theEvening = () => evening
export const useEvening = () => useSyncExternalStore(subscribe, theEvening, theEvening)
export function change(next: Partial<Omit<Evening, 'chat'>>) {
  evening = { ...evening, ...next }
  for (const f of readers) f()
}
export function say(by: Name, text: string, typed = false, args?: Line['args']) {
  const said: Line = { ...line(by, text, typed), args }
  evening = { ...evening, chat: [...evening.chat, said].slice(-40) }
  for (const f of readers) f()
  for (const f of heard) f(said)
}
/** Hear each new chat line once, on the page or on either phone. */
export function onLine(f: (line: Line) => void) {
  heard.add(f)
  return () => {
    heard.delete(f)
  }
}
export const lineText = (l: Line) => (l.typed ? l.text : tr(l.text, ...(l.args ?? [])))
