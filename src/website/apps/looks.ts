// The colours Maya's screens come in, what reads on each, and everyone's own.
import { CHALK, LIME } from '../kit'
import type { Name, Pair } from '../league'
import type { Places, Sky } from '../world/types'

const LOOKS = {
  day: ['lilac', false],
  dawn: ['lime', false],
  dusk: ['violet', true],
  night: ['night', true],
  sunset: ['orange', false],
  chat: ['green', false],
  pink: ['pink', false],
  chalk: ['chalk', false],
} satisfies Record<string, [Sky, boolean]>
export type Look = keyof typeof LOOKS
export const skyOf = (look: Look): Sky => LOOKS[look][0]
export const isDark = (look: Look) => LOOKS[look][1]

/** The same colours the court paints its skies, for when there's no court. */
const FLAT: Record<Sky, string> = {
  lime: '#D8FF3E',
  chalk: '#F5F6FF',
  orange: '#FF7A45',
  lilac: '#CABAFF',
  night: '#0C1240',
  violet: '#6A3BE8',
  pink: '#FF9CCB',
  green: '#1FA870',
  red: '#FF5B3D',
}
export const flatOf = (look: Look) => FLAT[skyOf(look)]

export const CLAY = '#FF7A45'
export const GRASS = '#1FA870'

/** Everyone's own colour: the ring round their face and their bar in the race. */
export const RING: Record<Name, string> = {
  maya: LIME,
  finn: '#72D6FF',
  jay: '#FF6798',
  ruby: '#AF94FF',
  liv: '#FFB13D',
  nico: '#53E3AC',
  zoe: '#FF6333',
  max: '#5388FF',
}
/** Give everyone standing somewhere their own ring. */
export const ringed = (places: Places): Places =>
  Object.fromEntries(
    Object.entries(places).map(([name, [x, z, y = 0, , size]]) => [
      name,
      [x, z, y, RING[name as Name] ?? CHALK, size],
    ]),
  )
/** Seen from your own baseline: your pair in front, you on the left. */
export const ends = ([a, b]: Pair, [c, d]: Pair, size = 1.2): Places =>
  ringed({
    [a]: [-2.6, 6.6, 0, '', size],
    [b]: [2.6, 6.6, 0, '', size],
    [c]: [-2.6, -5.4, 0, '', size],
    [d]: [2.6, -5.4, 0, '', size],
  })
