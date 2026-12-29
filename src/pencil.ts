// This data belongs to the person holding this device, never to a Player,
// booking, draft request, server session or share card.
import { confirmed, type Board, type Player } from '../shared/model'
import { chalk as prefix } from './deviceEdits'
type Pencil = { mates: string[]; knew: string[] }
export type Slate = Pencil & {
  remind?: number
  sent?: number
  out?: number
  seen?: string
  // Only the reminder revision, never the private URL or recovery value.
  seenReminder?: string
  practised?: boolean
  landed?: boolean
}
const memory = new Map<string, Slate>()
const split = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
export const tidyMate = (s: string) => {
  const chars: string[] = []
  for (const { segment } of split.segment(
    s.normalize('NFC').replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ''),
  )) {
    if (chars.length === 6 || segment.length > 80) break
    chars.push(segment)
  }
  return chars.join('')
}
const fold = (s: string) => s.trim().normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
export function matchChalk(input: Pencil, players: Player[]): Pencil {
  const mates = input.mates.slice()
  let unplaced = 0
  // Reserve all direct matches before placing unmatched arrivals. Several
  // people may have joined between reads, e.g. while the phone was asleep.
  for (const person of players) {
    if (input.knew.includes(person.id)) continue
    const labels = [person.courtName, person.name.trim().split(/\s/u)[0]]
      .filter(Boolean)
      .map((n) => fold(n!))
    const index = mates.findIndex((n) => !!n.trim() && labels.includes(fold(n)))
    if (index < 0) unplaced++
    else mates.splice(index, 1)
  }
  return {
    mates: mates.slice(unplaced),
    knew: [...new Set([...input.knew, ...players.map((p) => p.id)])],
  }
}
function slateKey({ group, me }: Board) {
  return prefix + group.id + ':' + me
}
export function checkSlates() {
  const current = new Map(memory)
  return (keep: ReadonlySet<string>) => {
    for (const [key, item] of current) {
      const id = key.slice(prefix.length).split(':')[0]
      if (!keep.has(id) && memory.get(key) === item) memory.delete(key)
    }
  }
}
export function forgetSlate(id?: string) {
  const key = prefix + (id ? id + ':' : '')
  for (const k of memory.keys()) if (k.startsWith(key)) memory.delete(k)
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(key)) localStorage.removeItem(k)
  } catch {
    /* Device storage is optional. */
  }
}
export function writeSlate(b: Board, next: Slate) {
  const k = slateKey(b)
  const item: Slate = {
    mates: hasResult(b) ? [] : next.mates.slice(0, 4).map(tidyMate),
    knew: next.knew,
    ...(next.remind ? { remind: next.remind } : {}),
    ...(next.sent ? { sent: next.sent } : {}),
    ...(next.out ? { out: next.out } : {}),
    ...(next.seen ? { seen: next.seen } : {}),
    ...(next.seenReminder ? { seenReminder: next.seenReminder } : {}),
    ...(next.landed ? { landed: true } : {}),
    ...(next.practised ? { practised: true } : {}),
  }
  memory.set(k, item)
  try {
    localStorage.setItem(k, JSON.stringify(item))
    memory.delete(k)
  } catch {
    /* Leave it in this window, even when storage is disabled. */
  }
}
const hasResult = ({ group, now }: Board) => group.games.some((g) => confirmed(g, now))
export function readSlate(b: Board): Slate {
  const k = slateKey(b)
  const players = b.group.players.filter((p) => !p.retired)
  try {
    const r: Slate = memory.get(k) ?? JSON.parse(localStorage.getItem(k) ?? 'null')
    if (
      r &&
      Array.isArray(r.mates) &&
      r.mates.every((m) => typeof m === 'string') &&
      Array.isArray(r.knew)
    ) {
      const next = matchChalk(r, players)
      return { ...r, ...next, mates: hasResult(b) ? [] : next.mates.map(tidyMate) }
    }
  } catch {
    /* A corrupt slate cannot block access. */
  }
  return { mates: [], knew: players.map((p) => p.id) }
}
