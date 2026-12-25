// Players: whatever picture they uploaded, on a thick coin. Say where people
// should be and springs do the travelling.
import {
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  type Object3D,
} from 'three'
import { PICTURES } from '../faces'
import { CHALK, NIGHT } from '../kit'
import { NAMES, type Name } from '../league'
import type { Clock } from './clock'
import type { Dust } from './dust'
import { loadPicture } from './pictures'
import { ease, slowDown, surface } from './tools'
import type { Places } from './types'

export type Player = {
  name: Name
  p: Vector3
  v: Vector3
  to: Vector3
  size: number
  target: number
  labelled: boolean
  /** Off the ground, or held there. */
  air: boolean
  held: boolean
}
const GRAVITY = 40

export function createPlayers(court: Object3D, clock: Clock, dust: Dust) {
  const coin = new CylinderGeometry(1, 1, 0.26, 48).rotateX(Math.PI / 2)
  const disc = new CircleGeometry(0.87, 48)
  const plain = surface({ color: NIGHT })
  const make = (name: Name) => {
    const group = new Group()
    const body = new Group()
    const rim = surface({ color: CHALK, roughness: 0.5 })
    const edge = new Mesh(coin, rim)
    edge.castShadow = true
    const behind = new Mesh(disc, plain)
    behind.position.set(0, 1, -0.135)
    behind.rotation.y = Math.PI
    edge.position.y = 1
    body.add(edge, behind)
    group.add(body)
    group.visible = false
    court.add(group)
    loadPicture(PICTURES[name], (map) => {
      const face = new Mesh(disc, new MeshBasicMaterial({ map }))
      face.position.set(0, 1, 0.135)
      body.add(face)
    })
    const player: Player = {
      name,
      p: new Vector3(-30, 14, 0),
      v: new Vector3(),
      to: new Vector3(-30, 14, 0),
      size: 0,
      target: 0,
      labelled: true,
      air: false,
      held: false,
    }
    return { ...player, group, body, rim, squash: 0, swing: 0, spin: 0, turn: 0 }
  }
  const everyone = NAMES.map(make)
  const by = Object.fromEntries(everyone.map((q) => [q.name, q])) as Record<
    Name,
    (typeof everyone)[number]
  >
  function fall(q: (typeof everyone)[number], far: number) {
    const { p, v, to } = q
    if (far > 1.6 && !q.air) {
      // Too far to shuffle. Hop.
      v.y = 9 + Math.min(6, far * 0.35)
      q.air = true
    }
    v.y -= GRAVITY * clock.dt
    p.y += v.y * clock.dt
    if (p.y > to.y) return
    if (v.y < -5) {
      q.squash = Math.min(1, -v.y / 16)
      q.air = false
      v.y = 0
      if (q.squash > 0.5) dust.burst(p.x, p.z, to.y + court.position.y, 12)
    } else if (far < 1.6) q.air = false
    p.y = to.y
    v.y = Math.max(0, v.y)
  }
  return {
    everyone: everyone as readonly Player[],
    home: (name: Name) => by[name].to,
    stand(places: Places, labels = true, size = 1) {
      for (const q of everyone) {
        const place = places[q.name]
        if (place) {
          const [x, z, y = 0, colour = CHALK, own = 1] = place
          if (q.target === 0) {
            // New arrivals drop in from above.
            q.p.set(x, y + 11, z)
            q.v.set(0, 0, 0)
          }
          q.to.set(x, y, z)
          q.target = own * size
          q.rim.color.set(colour)
          q.labelled = labels
        } else q.target = 0
        if (clock.still) {
          q.p.copy(q.to)
          q.size = q.target
        }
      }
    },
    hold(name: Name, held: boolean) {
      by[name].held = held
    },
    drop(name: Name, speed = 20) {
      const q = by[name]
      q.held = false
      if (clock.still) return
      q.v.y = -speed
      q.air = true
    },
    jump(name: Name, speed = 13) {
      const q = by[name]
      if (clock.still) return
      q.v.y = speed
      q.air = true
      q.p.y += 0.01
    },
    spin(name: Name, turns = 2, ms = 900) {
      const q = by[name]
      const turn = ++q.turn
      clock.tween(
        ms,
        (t) => {
          if (turn === q.turn) q.spin = t * turns * Math.PI * 2
        },
        () => {
          if (turn === q.turn) q.spin = 0
        },
        slowDown,
      )
    },
    squash(name: Name, k = 1) {
      if (!clock.still) by[name].squash = k
    },
    swing(name: Name) {
      by[name].swing = 1
    },
    release() {
      for (const q of everyone) q.held = false
    },
    /** Reduced motion: everybody is where they were going. */
    settle() {
      for (const q of everyone) {
        q.p.copy(q.to)
        q.v.set(0, 0, 0)
        q.size = q.target
        q.air = false
        q.squash = q.swing = q.spin = 0
      }
    },
    step(eye: Vector3, elevation: number) {
      const { dt } = clock
      for (const q of everyone) {
        q.size += (q.target - q.size) * ease(dt, q.target ? 14 : 9)
        q.group.visible = q.size > 0.02
        if (!q.group.visible) continue
        const { p, to } = q
        const dx = to.x - p.x
        const dz = to.z - p.z
        p.x += dx * ease(dt, 6.5)
        p.z += dz * ease(dt, 6.5)
        if (q.held) p.y += (to.y - p.y) * ease(dt, 7)
        else fall(q, Math.hypot(dx, dz))
        q.squash = Math.max(0, q.squash - dt * 3.4)
        q.swing = Math.max(0, q.swing - dt * 3.6)
        const flat = Math.sin(q.squash * Math.PI) * 0.26
        const lean = Math.sin(q.swing * Math.PI) * -0.3 * Math.sign(p.z || 1)
        q.group.position.copy(p)
        q.group.rotation.y = Math.atan2(eye.x - p.x, eye.z - p.z)
        q.body.rotation.set(-elevation * 0.55, q.spin, lean)
        q.body.scale.set(q.size * (1 + flat * 0.6), q.size * (1 - flat), q.size)
      }
    },
  }
}
export type Players = ReturnType<typeof createPlayers>
