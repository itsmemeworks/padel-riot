// The running order: one match, start to finish. Every scene has a sky, a turf
// and two camera positions. `beside` sits the court next to the words and
// `below` tucks it underneath them on a phone.
import type { FeatureId } from './kit'
import type { Sky, View } from './world/types'

/** Flat colours, for the static page and for browsers without WebGL. */
export const SKIES: Record<Sky, string> = {
  lime: '#d8ff3e',
  chalk: '#f5f6ff',
  orange: '#ff7a45',
  lilac: '#cabaff',
  night: '#0c1240',
  violet: '#6a3be8',
  pink: '#ff9ccb',
  green: '#1fa870',
  red: '#ff5b3d',
}
const BLUE = '#2148F5'
const GREEN = '#1F9D68'

export type SceneId =
  | 'top'
  | 'why'
  | FeatureId
  | 'any-court'
  | 'apps'
  | 'stats'
  | 'hosting'
  | 'plans'
  | 'faq'
export type Scene = {
  id: SceneId
  sky: Sky
  /** Light words on a dark sky. */
  dark?: boolean
  /** Panel colour, when night would disappear into the sky. */
  panel?: string
  turf: string
  /** How the court changes over on the way in. */
  via?: 'flip' | 'spin' | 'out'
  light?: number
  flood?: number
  beside: View
  below: View
  /** How many metres of height the court wants under the words. */
  need?: number
  /** All five courts are out. */
  away?: boolean
  /** The court moves into the phone on the page. */
  pane?: boolean
  /** No court here: the words have the whole page and simply scroll. */
  flow?: boolean
}

const side: View = { az: 1.42, el: 0.56, w: 42, sx: 0.215, sy: 0.06 }
const plan: View = { az: Math.PI / 2, el: 0.98, w: 41, sx: 0.215, sy: 0.04 }
const tour = { x: -18, z: -7 }
/** The court waits below the screen. */
const gone: Pick<Scene, 'beside' | 'below' | 'flow'> = {
  flow: true,
  beside: { az: 1.3, el: 0.5, w: 60, sx: 0, sy: 1.5 },
  below: { az: 1.3, el: 0.5, w: 30, sx: 0, sy: 1.5 },
}

export const SCENES: readonly Scene[] = [
  {
    id: 'top',
    sky: 'lime',
    turf: BLUE,
    beside: { az: 1.16, el: 0.46, w: 43, sx: 0.235, sy: 0.1 },
    below: { az: 1.3, el: 0.62, w: 26 },
  },
  {
    id: 'why',
    sky: 'violet',
    dark: true,
    turf: '#FF7A45',
    via: 'flip',
    beside: { ...side, az: 1.25, el: 0.62 },
    below: { az: 1.4, el: 0.75, w: 27 },
  },
  {
    id: 'find-time',
    sky: 'orange',
    turf: BLUE,
    via: 'spin',
    beside: side,
    below: { az: 1.5, el: 0.75, w: 27 },
  },
  {
    id: 'chat',
    sky: 'lilac',
    turf: GREEN,
    via: 'flip',
    beside: { ...side, az: 1.75, el: 0.5 },
    below: { az: 1.62, el: 0.7, w: 27 },
  },
  {
    id: 'any-court',
    sky: 'pink',
    turf: BLUE,
    via: 'out',
    away: true,
    need: 62,
    beside: { az: 1.3, el: 0.52, w: 142, sx: 0.175, sy: 0.03, ...tour },
    below: { az: 1.35, el: 0.66, w: 84, x: -20, z: -8 },
  },
  {
    id: 'draw',
    sky: 'night',
    dark: true,
    panel: '#1b245f',
    turf: BLUE,
    via: 'out',
    light: 0.55,
    flood: 1,
    beside: { ...side, el: 0.62, w: 43 },
    below: { az: 1.5, el: 0.75, w: 28 },
  },
  {
    id: 'teams',
    sky: 'chalk',
    turf: '#6A3BE8',
    via: 'flip',
    beside: { ...side, az: 1.72, el: 0.6, w: 43 },
    below: { az: 1.6, el: 0.75, w: 28 },
  },
  {
    id: 'picks',
    sky: 'green',
    dark: true,
    turf: BLUE,
    via: 'spin',
    beside: { ...side, el: 0.66, w: 43 },
    below: { az: 1.5, el: 0.8, w: 28 },
  },
  {
    id: 'match-day',
    sky: 'lime',
    turf: '#E85C97',
    via: 'flip',
    beside: { ...side, az: 1.9, el: 0.42, w: 41, sy: 0.12 },
    below: { az: 1.7, el: 0.6, w: 27 },
  },
  {
    id: 'numbers',
    sky: 'night',
    dark: true,
    panel: '#1b245f',
    turf: BLUE,
    via: 'spin',
    light: 0.4,
    flood: 0.9,
    beside: plan,
    below: { az: Math.PI / 2, el: 0.95, w: 25.5 },
  },
  {
    id: 'replay',
    sky: 'orange',
    turf: GREEN,
    via: 'flip',
    beside: { ...plan, el: 1.08, w: 40 },
    below: { az: Math.PI / 2, el: 1.08, w: 25 },
  },
  {
    id: 'cup',
    sky: 'violet',
    dark: true,
    turf: BLUE,
    via: 'flip',
    beside: { az: 1.45, el: 0.3, w: 38, sx: 0.22, sy: 0.16, y: 1.4 },
    below: { az: 1.5, el: 0.42, w: 25, y: 1 },
  },
  {
    id: 'apps',
    sky: 'pink',
    turf: BLUE,
    via: 'spin',
    pane: true,
    beside: side,
    below: { az: 1.5, el: 0.8, w: 28 },
  },
  { id: 'stats', sky: 'lilac', turf: BLUE, via: 'out', ...gone },
  {
    id: 'hosting',
    sky: 'lime',
    turf: BLUE,
    via: 'spin',
    beside: { ...plan, el: 0.8, w: 46, sx: 0.25 },
    below: { az: Math.PI / 2, el: 0.85, w: 26 },
  },
  { id: 'plans', sky: 'chalk', turf: BLUE, via: 'out', ...gone },
  { id: 'faq', sky: 'night', dark: true, panel: '#1b245f', turf: BLUE, light: 0.5, ...gone },
]

/** The ten stops in the bar at the bottom, in order. */
export const STOPS = [
  'find-time',
  'chat',
  'any-court',
  'draw',
  'teams',
  'picks',
  'match-day',
  'numbers',
  'replay',
  'cup',
] as const satisfies readonly SceneId[]

/** The scene behind an address, old links included. */
export function sceneFor(path: string): SceneId | undefined {
  if (!path) return 'top'
  if (path === 'targets') return 'cup'
  if (path.startsWith('numbers/')) return 'numbers'
  return SCENES.find((s) => s.id === path)?.id
}
