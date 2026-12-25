// Court positions and set moves the demos have in common.
import { CHALK, LIME, ORANGE } from './kit'
import type { Name, Pair } from './league'
import type { Places, World } from './world/types'

type Spot = [x: number, z: number]
/** a and b are the visitor's side. c and d are across the net. */
export const SPOT = {
  a: [2.9, 7.7],
  b: [-2.9, 7.7],
  c: [2.9, -7.7],
  d: [-2.9, -7.7],
} satisfies Record<string, Spot>

export const foursome = (left: Pair, right: Pair, size = 1): Places => ({
  [left[0]]: [...SPOT.a, 0, LIME, size],
  [left[1]]: [...SPOT.b, 0, LIME, size],
  [right[0]]: [...SPOT.c, 0, ORANGE, size],
  [right[1]]: [...SPOT.d, 0, ORANGE, size],
})
export const bench = (names: readonly Name[]): Places =>
  Object.fromEntries(
    names.map((n, i) => [n, [-7.5, (i - (names.length - 1) / 2) * 3.4, 0.1, CHALK, 0.72]]),
  )
export function rally(world: World, left: Pair, right: Pair, onHit?: () => void) {
  world.play(
    [left[0], right[1], left[1], right[0]],
    { [left[0]]: SPOT.a, [left[1]]: SPOT.b, [right[0]]: SPOT.c, [right[1]]: SPOT.d },
    onHit,
  )
}
/** Players spinning above the court, mid-shuffle. */
export function whirl(world: World, names: readonly Name[], turn: number, radius = 1) {
  const places: Places = {}
  names.forEach((n, i) => {
    const angle = (i / names.length) * Math.PI * 2 + turn * 1.3
    places[n] = [Math.cos(angle) * 3.1 * radius, Math.sin(angle) * 5 * radius, 4 + (i % 2)]
    world.hold(n, !world.still)
  })
  world.stand(places, false, 0.9)
}
