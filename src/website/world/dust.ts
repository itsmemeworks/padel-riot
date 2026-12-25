// Whatever gets kicked up: sand, rings around a landing and motes in the air.
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
  type Scene,
} from 'three'
import { LIME } from '../kit'
import type { Clock } from './clock'
import type { Textures } from './textures'
import { slowDown } from './tools'

const GRAINS = 260
const MOTES = 240
const GONE = -999

export function createDust(scene: Scene, textures: Textures, clock: Clock, random: () => number) {
  const place = new Float32Array(GRAINS * 3).fill(GONE)
  const speed = new Float32Array(GRAINS * 3)
  const life = new Float32Array(GRAINS)
  const shape = new BufferGeometry()
  const position = new BufferAttribute(place, 3)
  shape.setAttribute('position', position)
  const speck = { map: textures.dot, transparent: true, depthWrite: false }
  const grains = new Points(
    shape,
    new PointsMaterial({ ...speck, size: 0.42, color: '#FFF0CC', opacity: 0.75 }),
  )
  grains.frustumCulled = false

  const drifting = new Float32Array(MOTES * 3)
  for (let i = 0; i < MOTES * 3; i += 3) {
    drifting[i] = (random() - 0.5) * 90
    drifting[i + 1] = random() * 34 - 6
    drifting[i + 2] = (random() - 0.5) * 110
  }
  const air = new BufferGeometry()
  air.setAttribute('position', new BufferAttribute(drifting, 3))
  const motes = new Points(air, new PointsMaterial({ ...speck, size: 0.16, opacity: 0.55 }))
  motes.frustumCulled = false

  const circle = new RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2)
  const rings = Array.from({ length: 6 }, () => {
    const material = new MeshBasicMaterial({
      color: LIME,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    })
    const mesh = new Mesh(circle, material)
    mesh.visible = false
    mesh.renderOrder = 3
    scene.add(mesh)
    return { mesh, material, turn: 0 }
  })
  scene.add(grains, motes)
  let grain = 0
  let ring = 0
  let settled = true
  return {
    burst(x: number, z: number, y = 0, count = 22, colour = LIME) {
      if (clock.still) return
      settled = false
      for (let i = 0; i < count; i++) {
        const k = grain++ % GRAINS
        const angle = Math.random() * Math.PI * 2
        const push = 1.5 + Math.random() * 4
        const dx = Math.cos(angle)
        const dz = Math.sin(angle)
        place.set([x + dx * 0.6, y + 0.15, z + dz * 0.6], k * 3)
        speed.set([dx * push, 1 + Math.random() * 3.4, dz * push], k * 3)
        life[k] = 0.5 + Math.random() * 0.5
      }
      const next = rings[ring++ % rings.length]
      const { mesh, material } = next
      const turn = ++next.turn
      mesh.visible = true
      mesh.position.set(x, y + 0.06, z)
      material.color.set(colour)
      clock.tween(
        620,
        (t) => {
          if (turn !== next.turn) return
          mesh.scale.setScalar(0.8 + t * 3)
          material.opacity = (1 - t) * 0.9
        },
        () => {
          if (turn === next.turn) mesh.visible = false
        },
        slowDown,
      )
    },
    step() {
      const { dt } = clock
      if (!clock.still) {
        motes.rotation.y = clock.now * 0.012
        motes.position.y = Math.sin(clock.now * 0.3)
      }
      if (settled) return
      settled = true
      for (let i = 0; i < GRAINS; i++) {
        if (life[i] <= 0) continue
        const k = i * 3
        life[i] -= dt
        speed[k + 1] -= 9 * dt
        for (let axis = k; axis < k + 3; axis++) place[axis] += speed[axis] * dt
        if (life[i] <= 0) place[k + 1] = GONE
        else settled = false
      }
      position.needsUpdate = true
    },
  }
}
export type Dust = ReturnType<typeof createDust>
