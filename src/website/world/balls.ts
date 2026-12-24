// The match ball and its trail, a rally that never quite ends, balls raining
// down after a win, and one ball per match when two players compare records.
import {
  Color,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
  type Scene,
} from 'three'
import { CHALK, LIME, ORANGE } from '../kit'
import type { Name } from '../league'
import type { Clock, Running } from './clock'
import type { Dust } from './dust'
import type { Players } from './players'
import type { Textures } from './textures'
import { mix, steady, surface } from './tools'
import type { Point } from './types'

const SIZE = 0.34
const TRAIL = 16
const RAIN = 80
const MARKS = 44
/** Seconds from one racket to the next, and when in that time the ball bounces. */
const SHOT = 1.05
const BOUNCE = 0.72

type Rally = {
  order: Name[]
  spots: Partial<Record<Name, [number, number]>>
  onHit?: () => void
  hit: number
  t: number
  bounced: boolean
}
type Drop = { p: Vector3; v: Vector3 }
type Mark = { x: number; z: number; wait: number }

export function createBalls(
  scene: Scene,
  court: Object3D,
  textures: Textures,
  clock: Clock,
  players: Players,
  dust: Dust,
) {
  const shape = new SphereGeometry(SIZE, 24, 16)
  const felt = surface({
    map: textures.felt,
    roughness: 1,
    emissive: '#5b7000',
    emissiveIntensity: 0.35,
  })
  const ball = new Mesh(shape, felt)
  ball.castShadow = true
  ball.visible = false
  const trail = new InstancedMesh(
    new SphereGeometry(0.3, 10, 8),
    new MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.3, depthWrite: false }),
    TRAIL,
  )
  trail.frustumCulled = false
  trail.visible = false
  scene.add(ball, trail)
  const past = Array.from({ length: TRAIL * 2 }, () => new Vector3())
  let known = 0
  let scale = 1
  let rally: Rally | null = null
  let flight: Running | null = null
  let pinned: Point | null = null
  const one = new Object3D()

  function spotOf(name: Name): [number, number] {
    const spot = rally?.spots[name]
    if (spot) return spot
    const { x, z } = players.home(name)
    return [x, z]
  }
  function hit(r: Rally) {
    r.t += clock.dt / SHOT
    if (r.t >= 1) {
      r.t -= 1
      r.hit++
      r.bounced = false
      players.swing(r.order[r.hit % r.order.length])
      r.onHit?.()
      if (rally !== r) return
    }
    const [x0, z0] = spotOf(r.order[r.hit % r.order.length])
    const [x1, z1] = spotOf(r.order[(r.hit + 1) % r.order.length])
    const inFront = (z: number) => z - Math.sign(z) * 0.7
    const { t } = r
    let y: number
    if (t < BOUNCE) {
      const k = t / BOUNCE
      y = 1.3 * (1 - k) + 4 * 2.9 * k * (1 - k)
    } else {
      const k = ((t - BOUNCE) / (1 - BOUNCE)) * 0.62
      y = 4 * 0.62 * k * (1 - k) * 1.6
    }
    ball.visible = true
    ball.position.set(mix(x0, x1, t), y + SIZE, mix(inFront(z0), inFront(z1), t))
    if (!r.bounced && t >= BOUNCE) {
      r.bounced = true
      dust.burst(ball.position.x, ball.position.z, 0, 5, CHALK)
    }
    ball.position.y += court.position.y
  }
  function follow() {
    if (!ball.visible) {
      known = 0
      trail.visible = false
      return
    }
    ball.rotation.x += clock.dt * 7
    ball.rotation.z += clock.dt * 4
    ball.scale.setScalar(scale)
    const newest = past.pop()!.copy(ball.position)
    past.unshift(newest)
    known = Math.min(known + 1, past.length)
    trail.visible = true
    one.rotation.set(0, 0, 0)
    for (let i = 0; i < TRAIL; i++) {
      const at = i * 2 + 1
      one.scale.setScalar(at < known ? scale * (1 - i / TRAIL) : 0)
      one.position.copy(past[at])
      one.updateMatrix()
      trail.setMatrixAt(i, one.matrix)
    }
    trail.instanceMatrix.needsUpdate = true
  }

  const rain = new InstancedMesh(shape, felt, RAIN)
  rain.castShadow = true
  rain.frustumCulled = false
  rain.visible = false
  const drops: Drop[] = Array.from({ length: RAIN }, () => ({ p: new Vector3(), v: new Vector3() }))
  let raining = 0
  function bounce({ p, v }: Drop) {
    v.y -= 24 * clock.dt
    p.addScaledVector(v, clock.dt)
    if (p.y < SIZE) {
      p.y = SIZE
      v.y = Math.abs(v.y) * 0.66
      v.x *= 0.97
      v.z *= 0.97
      if (v.y < 0.8) v.y = 0
    }
    // The glass keeps them in.
    if (p.y > 4) return
    if (Math.abs(p.x) > 4.6) {
      p.x = Math.sign(p.x) * 4.6
      v.x *= -0.75
    }
    if (Math.abs(p.z) > 9.6) {
      p.z = Math.sign(p.z) * 9.6
      v.z *= -0.75
    }
  }
  function nudge({ p }: Drop, { p: q }: Drop) {
    const x = p.x - q.x
    const y = p.y - q.y
    const z = p.z - q.z
    const square = x * x + y * y + z * z
    if (square >= 0.46 || square <= 1e-4) return
    const gap = Math.sqrt(square)
    const push = (SIZE * 2 - gap) / 2 / gap
    p.x += x * push
    p.y += y * push
    p.z += z * push
    q.x -= x * push
    q.y = Math.max(SIZE, q.y - y * push)
    q.z -= z * push
  }
  function pour() {
    for (let i = 0; i < raining; i++) {
      const drop = drops[i]
      bounce(drop)
      for (let j = 0; j < i; j++) nudge(drop, drops[j])
      one.position.copy(drop.p)
      one.rotation.set(drop.p.z * 2, 0, -drop.p.x * 2)
      one.scale.setScalar(1)
      one.updateMatrix()
      rain.setMatrixAt(i, one.matrix)
    }
    rain.instanceMatrix.needsUpdate = true
  }

  const marks = new InstancedMesh(shape, surface({ roughness: 1 }), MARKS)
  marks.castShadow = true
  marks.frustumCulled = false
  marks.visible = false
  marks.setColorAt(0, new Color(LIME))
  let counted: Mark[] = []
  let since = 0
  function count() {
    const waited = clock.now - since
    counted.forEach(({ x, z, wait }, i) => {
      const t = clock.still ? 9 : waited - wait
      let y = 0
      if (t < 0) y = 40
      else if (t < 0.38) y = 9 * (1 - (t / 0.38) ** 2)
      else if (t < 0.68) y = 4 * 1.1 * ((t - 0.38) / 0.3) * (1 - (t - 0.38) / 0.3)
      one.position.set(x, y + SIZE, z)
      one.rotation.set(0, 0, 0)
      one.scale.setScalar(1.12)
      one.updateMatrix()
      marks.setMatrixAt(i, one.matrix)
    })
    marks.instanceMatrix.needsUpdate = true
  }
  court.add(rain, marks)

  const balls = {
    play(order: Name[] | null, spots: Rally['spots'] = {}, onHit?: () => void) {
      rally =
        order?.length && !clock.still ? { order, spots, onHit, hit: 0, t: 0, bounced: false } : null
      if (rally) return
      known = 0
      if (!flight && !pinned) ball.visible = false
    },
    fly(from: Point, to: Point, ms: number, height: number, end?: () => void) {
      flight?.stop()
      const step = (t: number) => {
        ball.visible = true
        ball.position.set(
          mix(from[0], to[0], t),
          mix(from[1], to[1], t) + 4 * height * t * (1 - t),
          mix(from[2], to[2], t),
        )
      }
      const done = () => {
        flight = null
        end?.()
      }
      if (clock.still) {
        ball.visible = false
        done()
      } else flight = clock.tween(ms, step, done, steady)
    },
    scrub(point: Point | null) {
      if (!point && pinned && !rally && !flight) ball.visible = false
      pinned = point
    },
    size(k: number) {
      scale = k
    },
    rain(amount = RAIN) {
      raining = clock.still ? 0 : Math.min(RAIN, Math.max(0, Math.round(amount)))
      rain.visible = raining > 0
      rain.count = raining
      for (let i = 0; i < raining; i++) {
        const { p, v } = drops[i]
        p.set((Math.random() - 0.5) * 8.4, 10 + i * 0.42, (Math.random() - 0.5) * 18)
        v.set((Math.random() - 0.5) * 5, -4, (Math.random() - 0.5) * 5)
      }
    },
    tally(left: number | null, right = 0, leftColour = LIME, rightColour = ORANGE) {
      marks.visible = left !== null
      if (left === null) return
      since = clock.now
      const colour = new Color()
      const row = (amount: number, side: number): Mark[] =>
        Array.from({ length: amount }, (_, i) => ({
          x: 4.25 - Math.floor(i / 9) * 0.95,
          z: side * (1.05 + (i % 9) * 0.95),
          wait: i * 0.045 + (side < 0 ? 0.06 : 0),
        }))
      counted = [...row(left, 1), ...row(right, -1)].slice(0, MARKS)
      marks.count = counted.length
      counted.forEach(({ z }, i) => marks.setColorAt(i, colour.set(z > 0 ? leftColour : rightColour)))
      if (marks.instanceColor) marks.instanceColor.needsUpdate = true
    },
    /** Off court, wherever it was going. */
    away() {
      flight?.stop()
      flight = null
      balls.play(null)
      balls.rain(0)
      balls.tally(null)
      scale = 1
    },
    step() {
      if (pinned) {
        ball.visible = true
        ball.position.set(...pinned)
      } else if (rally && !flight) hit(rally)
      follow()
      if (raining) pour()
      if (marks.visible) count()
    },
  }
  return balls
}
