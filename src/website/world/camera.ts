import { PerspectiveCamera, Vector3 } from 'three'
import { FOV } from '../framing'
import type { Clock } from './clock'
import { ease } from './tools'
import type { View } from './types'

type Shot = Required<View>
const KEYS = ['az', 'el', 'w', 'x', 'y', 'z', 'sx', 'sy'] as const

export function createCamera(clock: Clock) {
  const lens = new PerspectiveCamera(FOV, 1, 4, 2600)
  const now: Shot = { az: 1.2, el: 0.45, w: 40, x: 0, y: 0.6, z: 0, sx: 0, sy: 0 }
  const next: Shot = { ...now }
  const lean = { x: 0, y: 0 }
  const point = new Vector3()
  let jolt = 0
  const camera = {
    lens,
    now,
    /** How much it breathes, and how tightly it follows. */
    drift: 1,
    stiff: 5.5,
    aim(v: View, cut = false) {
      next.az = v.az
      next.el = v.el
      next.w = v.w
      next.x = v.x ?? 0
      next.y = v.y ?? 0.6
      next.z = v.z ?? 0
      next.sx = v.sx ?? 0
      next.sy = v.sy ?? 0
      if (cut || clock.still) Object.assign(now, next)
    },
    settle: () => void Object.assign(now, next),
    shake(k: number) {
      if (!clock.still) jolt = k
    },
    /** Lean a little towards the pointer, from −1 to 1. */
    lean(x: number, y: number) {
      lean.x += (x - lean.x) * 0.2
      lean.y += (y - lean.y) * 0.2
    },
    follow() {
      const k = ease(clock.dt, camera.stiff)
      for (const key of KEYS) now[key] += (next[key] - now[key]) * k
      jolt = Math.max(0, jolt - clock.dt * 1.8)
    },
    place() {
      const { width, height } = clock
      const drift = clock.still ? 0 : camera.drift
      const az = now.az + (Math.sin(clock.now * 0.28) * 0.05 + lean.x * 0.07) * drift
      const el = now.el + (Math.sin(clock.now * 0.21) * 0.015 - lean.y * 0.04) * drift
      const away = now.w / (2 * Math.tan((lens.fov * Math.PI) / 360) * lens.aspect)
      lens.position.set(
        now.x + away * Math.cos(el) * Math.sin(az),
        now.y + away * Math.sin(el),
        now.z + away * Math.cos(el) * Math.cos(az),
      )
      lens.lookAt(now.x, now.y, now.z)
      const k = jolt * jolt * 16
      const x = k && (Math.random() - 0.5) * k
      const y = k && (Math.random() - 0.5) * k
      lens.setViewOffset(width, height, x - now.sx * width, y - now.sy * height, width, height)
      lens.updateMatrixWorld()
    },
    resize() {
      lens.aspect = clock.width / clock.height
      lens.updateProjectionMatrix()
    },
    /** Screen position in CSS pixels, and depth. */
    project(x: number, y: number, z: number): [number, number, number] {
      point.set(x, y, z).project(lens)
      return [(point.x * 0.5 + 0.5) * clock.width, (0.5 - point.y * 0.5) * clock.height, point.z]
    },
  }
  return camera
}
export type Camera = ReturnType<typeof createCamera>
