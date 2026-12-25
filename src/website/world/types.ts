import type { Name } from '../league'

// Metres on a regulation 10 × 20 court. The camera usually sits on +x, so
// +z is screen left (the visitor's side) and −z is screen right.
export type Point = [x: number, y: number, z: number]
/** x, z, height off the court, rim colour, size. */
export type Place = [x: number, z: number, y?: number, rim?: string, size?: number]
export type Places = Partial<Record<Name, Place>>
export type Sky = 'lime' | 'chalk' | 'orange' | 'lilac' | 'night' | 'violet' | 'pink' | 'green' | 'red'
/** az/el in radians, w = metres across the frame, sx/sy push the subject off centre (−.5 to .5). */
export type View = {
  az: number
  el: number
  w: number
  x?: number
  y?: number
  z?: number
  sx?: number
  sy?: number
}
export type Pane = { x: number; y: number; w: number; h: number; k: number; solo: boolean }

/**
 * Everything the page and the phones can ask of the 3D court. Calls are
 * always safe: before the 3D chunk arrives, without WebGL and during
 * prerendering they reach a stage that does nothing.
 */
export interface World {
  /** True when the visitor prefers reduced motion. Moves land immediately. */
  readonly still: boolean
  /** Lighting and set pieces, eased towards these values. */
  readonly S: { flood: number; away: number; light: number }
  size(): [number, number]
  view(v: View, now?: boolean): void
  setSky(sky: Sky): void
  turf(colour: string): void

  /** Seat these players and hide the rest. */
  stand(places: Places, labels?: boolean, size?: number): void
  /** Hold a player in the air (true) or let gravity have them (false). */
  hold(name: Name, held: boolean): void
  /** Throw a player down at the court. */
  drop(name: Name, speed?: number): void
  jump(name: Name, speed?: number): void
  spin(name: Name, turns?: number, ms?: number): void
  squash(name: Name, k?: number): void
  says(name: Name, text: string | null, ms?: number): void
  /** Season race mode: name tags sit beside the players. */
  lanes(on: boolean): void

  /** Numbers or words painted on each half of the turf. */
  paint(
    left: string | number | null,
    right: string | number | null,
    leftColour?: string,
    rightColour?: string,
    x?: number,
    scale?: number,
  ): void
  /** A name painted right across the court. */
  sign(text: string | null, colour?: string): void
  /** One ball per match, dropped on each side. */
  tally(left: number | null, right?: number, leftColour?: string, rightColour?: string): void
  podium(heights: number[] | null): void
  award(prize: 'cup' | 'badge' | 'spoon' | null): void
  /** Rain this many balls. Zero stops. */
  rain(count?: number): void
  burst(x: number, z: number, y?: number, count?: number, colour?: string): void
  shake(k?: number): void

  /** Keep a rally going between these places. Null stops it. */
  play(order: Name[] | null, spots?: Partial<Record<Name, [number, number]>>, onHit?: () => void): void
  fly(from: Point, to: Point, ms: number, height: number, end?: () => void): void
  /** Ball size. 1 is regulation. */
  big(k: number): void
  /** How much the camera breathes. */
  drift(k: number): void
}

/** Only the scroll director and the phones' frame need these. */
export interface Stage extends World {
  mount(host: HTMLElement): void
  /** Called every frame before drawing, with seconds since the last one. */
  onFrame(f: ((dt: number) => void) | null): void
  /** Called every frame after drawing. */
  afterFrame(f: (() => void) | null): void
  onResize(f: ((w: number, h: number) => void) | null): void
  mixSky(a: Sky, b: Sky, r: number, at?: [number, number]): void
  /** The change-over: the main court flips, spins or rises with the scroll. */
  readonly move: { flip: number; spin: number; y: number }
  /** Pin the ball to a point while the scroll owns it. */
  scrub(p: Point | null): void
  scroll(y: number): void
  /** Screen position of a point on the main court or, with `court`, one of the four away courts. */
  project(p: Point, court?: number): [x: number, y: number, depth: number]
  /** Where an away court lives, for the booking tour. */
  awayAt(court: number): Point
  readonly cameraWidth: number
  /** Draw the court again inside a phone's screen. */
  pane(p: Pane | null): void
  paneSky(sky: Sky): string
  stiff(rate: number): void
  /** False when only the flat page is available. */
  readonly live: boolean
  /** Undo everything a scene may have left behind. */
  clear(): void
}
