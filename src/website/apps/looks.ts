// The nine colours Maya's screens come in, and what reads on each.
import type { Sky } from '../world/types'

const LOOKS = {
  day: ['lilac', false],
  dawn: ['lime', false],
  dusk: ['violet', true],
  night: ['night', true],
  sunset: ['orange', false],
  fire: ['red', false],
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
