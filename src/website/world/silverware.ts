// The podium, the cup, the badge and the wooden spoon.
import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type Object3D,
} from 'three'
import { CHALK, LIME, NIGHT } from '../kit'
import type { Clock } from './clock'
import type { Dust } from './dust'
import { drawing, ease, painted, slowDown, texture, withFont, surface } from './tools'

export type Prize = 'cup' | 'badge' | 'spoon'
const metal = (color: string, roughness = 0.35) => surface({ color, roughness })
/** The outline of half a trophy, spun around the middle. */
const CUP = [
  [0, 0],
  [1.4, 0],
  [1.4, 0.4],
  [1, 0.6],
  [0.4, 0.95],
  [0.34, 1.7],
  [0.6, 2.05],
  [1.6, 2.8],
  [2, 4.4],
  [2.1, 5],
  [1.86, 5],
  [1.7, 4.3],
  [0, 2.9],
].map(([x, y]) => new Vector2(x, y))

function cup() {
  const lime = metal(LIME)
  lime.side = DoubleSide
  const bowl = new Mesh(new LatheGeometry(CUP, 48), lime)
  const handles = [1, -1].map((k) => {
    const handle = new Mesh(new TorusGeometry(0.95, 0.17, 12, 28, Math.PI), metal(LIME))
    handle.position.set(k * 1.75, 3.75, 0)
    handle.rotation.z = (-k * Math.PI) / 2
    return handle
  })
  return [bowl, ...handles]
}
function spoon() {
  const wood = metal('#D69A5B', 0.8)
  const bowl = new Mesh(new SphereGeometry(1.35, 32, 20), wood)
  bowl.scale.set(1, 1.35, 0.4)
  bowl.position.y = 5.3
  const stick = new Mesh(new CylinderGeometry(0.2, 0.3, 4.4, 14), wood)
  stick.position.y = 2.1
  return [bowl, stick]
}
function badge() {
  const canvas = drawing(256, 256)
  const pen = canvas.getContext('2d')!
  const map = texture(canvas)
  withFont('15', () => {
    pen.fillStyle = '#CABAFF'
    pen.fillRect(0, 0, 256, 256)
    pen.strokeStyle = NIGHT
    pen.lineWidth = 10
    pen.beginPath()
    pen.arc(128, 128, 104, 0, 7)
    pen.stroke()
    pen.fillStyle = NIGHT
    pen.font = painted(150)
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText('15', 128, 138)
    map.needsUpdate = true
  })
  const rim = new CylinderGeometry(2.6, 2.6, 0.5, 56).rotateX(Math.PI / 2)
  const edge = new Mesh(rim, metal('#7440EE', 0.5))
  const front = new Mesh(new CircleGeometry(2.35, 48), new MeshBasicMaterial({ map }))
  const behind = front.clone()
  edge.position.y = front.position.y = behind.position.y = 3
  front.position.z = 0.27
  behind.position.z = -0.27
  behind.rotation.y = Math.PI
  return [edge, front, behind]
}

export function createSilverware(
  court: Object3D,
  net: Object3D[],
  clock: Clock,
  dust: Dust,
  shake: (k: number) => void,
) {
  const shelf = (parts: Mesh[]) => {
    const group = new Group()
    for (const part of parts) part.castShadow = true
    group.add(...parts)
    group.visible = false
    group.scale.setScalar(0.001)
    court.add(group)
    return group
  }
  const prizes: Record<Prize, Group> = {
    cup: shelf(cup()),
    badge: shelf(badge()),
    spoon: shelf(spoon()),
  }
  let prize: Group | null = null

  const blocks = [LIME, CHALK, '#CABAFF'].map((color, i) => {
    const mesh = new Mesh(new BoxGeometry(2.6, 1, 2.9), metal(color, 0.7))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.position.set(-0.6, 0, [0, 3.5, -3.5][i])
    mesh.visible = false
    court.add(mesh)
    return { mesh, height: 0, target: 0 }
  })
  return {
    podium(heights: number[] | null) {
      blocks.forEach((block, i) => {
        block.target = heights?.[i] ?? 0
        if (clock.still) block.height = block.target
      })
    },
    award(name: Prize | null) {
      const old = prize
      const next = (prize = name && prizes[name])
      for (const part of net) part.visible = !next
      if (old && old !== next)
        clock.tween(
          200,
          (t) => {
            if (prize !== old) old.scale.setScalar(Math.max(0.001, 1 - t))
          },
          () => {
            if (prize !== old) old.visible = false
          },
        )
      if (!next) return
      next.visible = true
      clock.tween(
        620,
        (t) => {
          if (prize !== next) return
          // Lands a touch too big, then settles.
          const size = t < 0.7 ? (t / 0.7) * 1.18 : 1.18 - (0.18 * (t - 0.7)) / 0.3
          next.scale.setScalar(Math.max(0.001, size))
          next.position.y = (1 - t) * 6
        },
        undefined,
        slowDown,
      )
      clock.tween(
        420,
        () => {},
        () => {
          if (prize !== next) return
          dust.burst(0, 0, 0, 30)
          shake(0.7)
        },
      )
    },
    step() {
      if (prize) prize.rotation.y = clock.still ? 0.4 : clock.now * 1.1
      for (const block of blocks) {
        block.height += (block.target - block.height) * ease(clock.dt, 7)
        block.mesh.visible = block.height > 0.03
        block.mesh.scale.y = Math.max(0.01, block.height)
        block.mesh.position.y = block.height / 2
      }
    },
  }
}
