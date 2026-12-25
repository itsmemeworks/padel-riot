// The court inside Maya's phone thinks in the phone's own 390 × 844. The
// page's camera is then moved so that court lands exactly on her screen.
import type { World, Stage, View } from '../world/types'

export const SCREEN: [w: number, h: number] = [390, 844]
type Full = Required<View>
const NEUTRAL = { x: 0, y: 0.6, z: 0, sx: 0, sy: 0 }

export class PhoneCamera {
  private to: Full = { az: 1.5708, el: 0.62, w: 26, ...NEUTRAL }
  private now: Full | null = null

  aim(v: View) {
    this.to = { ...NEUTRAL, ...v }
  }
  /** Where the page's camera goes for this court to sit inside `screen`. */
  view(screen: DOMRect, dt: number, [w, h]: [number, number], still: boolean): View {
    const ease = this.now && !still ? 1 - Math.exp(-dt * 5.5) : 1
    const now = (this.now ??= { ...this.to })
    for (const k of Object.keys(now) as (keyof Full)[]) now[k] += (this.to[k] - now[k]) * ease
    return {
      ...now,
      w: (now.w * w) / screen.width,
      sx: (screen.left + screen.width * (0.5 + now.sx)) / w - 0.5,
      sy: (screen.top + screen.height * (0.5 + now.sy)) / h - 0.5,
    }
  }
}

/** Everything goes to the real court except its size, its camera and its sky. */
export const phoneWorld = (stage: Stage, camera: PhoneCamera): World =>
  Object.create(stage, {
    size: { value: () => SCREEN },
    view: { value: (v: View) => camera.aim(v) },
    setSky: { value: stage.paneSky.bind(stage) },
  }) as World

/** Put away whatever the last screen left out. The next one seats its players. */
export function clearCourt(world: World, names: readonly Parameters<World['says']>[0][]) {
  world.award(null)
  world.sign(null)
  world.lanes(false)
  world.play(null)
  world.paint(null, null)
  world.tally(null)
  world.rain(0)
  world.podium(null)
  world.big(1)
  world.S.away = 0
  for (const n of names) {
    world.says(n, null)
    world.hold(n, false)
  }
}
