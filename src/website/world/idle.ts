import type { Stage } from './types'

const nothing = () => {}
const reduced = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** A court that stays off stage: prerendering, slow connections and no WebGL. */
export const idle: Stage = {
  get still() {
    return reduced()
  },
  S: { flood: 0, away: 0, light: 1 },
  move: { flip: 0, spin: 0, y: 0 },
  live: false,
  cameraWidth: 40,
  size: () => (typeof innerWidth === 'undefined' ? [1440, 900] : [innerWidth, innerHeight]),
  project: () => [0, 0, 1],
  awayAt: () => [0, 0, 0],
  paneSky: () => '',
  view: nothing,
  setSky: nothing,
  turf: nothing,
  stand: nothing,
  hold: nothing,
  drop: nothing,
  jump: nothing,
  spin: nothing,
  squash: nothing,
  says: nothing,
  lanes: nothing,
  paint: nothing,
  sign: nothing,
  tally: nothing,
  podium: nothing,
  award: nothing,
  rain: nothing,
  burst: nothing,
  shake: nothing,
  play: nothing,
  fly: (_from, _to, _ms, _height, end) => end?.(),
  big: nothing,
  drift: nothing,
  mount: nothing,
  onFrame: nothing,
  afterFrame: nothing,
  onResize: nothing,
  mixSky: nothing,
  scrub: nothing,
  scroll: nothing,
  pane: nothing,
  stiff: nothing,
  clear: nothing,
}
