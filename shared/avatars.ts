import type { Player } from './model.js'

// The app, exported cards and native clients all start with the same 24-bit RGB values.
export const playerColours = [
  0xd8ff3e, 0x72d6ff, 0xff6798, 0xaf94ff, 0xffb13d, 0x53e3ac, 0xff6333, 0x5388ff, 0xfbe1b9, 0x41afad,
  0xe666ff, 0x82d637, 0xffaccf, 0xa9ffe7, 0xc59876, 0xd4dfff,
] as const

export const playerRGB = (slot?: number) => playerColours[slot ?? 0] ?? playerColours[0]

// Reserve assigned slots first, even in a partially upgraded squad. A new player
// takes the first unused colour. Bigger hosted groups reuse the least common one.
export function assignColours(players: Player[]) {
  const counts: number[] = playerColours.map(() => 0)
  const pending: Player[] = []
  for (const p of players) {
    if (p.retired) continue
    const slot = p.colour
    if (slot !== undefined && Number.isInteger(slot) && counts[slot] === 0) counts[slot]++
    else pending.push(p)
  }
  for (const p of pending) {
    const slot = counts.indexOf(Math.min(...counts))
    p.colour = slot
    counts[slot]++
  }
}

// Preview the same admission without reserving a slot or changing older profiles.
export function nextColour(players: Player[]) {
  const incoming: Player = { id: '', name: '' }
  assignColours([...players.map((p) => ({ ...p })), incoming])
  return incoming.colour!
}
