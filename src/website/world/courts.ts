// Regulation padel courts, in metres. Glass at the backs (3 m), stepping down
// at the corners (3 m then 2 m), wire cage towards the net and a gap to walk in.
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Shape,
  Vector3,
  type Camera,
  type Material,
  type Scene,
} from 'three'
import { BLUE, CHALK, NIGHT } from '../kit'
import type { Clock } from './clock'
import type { Textures } from './textures'
import { clamp, ease, slowDown, surface } from './tools'

/** An upright panel: from x, z to x, z, between two heights. */
type Panel = [x0: number, z0: number, x1: number, z1: number, low: number, high: number]
/** Centre, then size. */
type Bar = [x: number, y: number, z: number, w: number, h: number, d: number]
type Side = { facing: [x: number, z: number]; glass: Panel[]; mesh: Panel[]; steel: Bar[] }

const POST = 0.1
const RAIL = POST * 0.8
const THIN = 0.06
const back = (s: number): Side => ({
  facing: [0, s],
  glass: [[-5, s * 10, 5, s * 10, 0, 3]],
  mesh: [[-5, s * 10, 5, s * 10, 3, 4]],
  steel: [
    [-5, 2, s * 10, POST, 4, POST],
    [5, 2, s * 10, POST, 4, POST],
    [0, 3.5, s * 10, THIN, 1, THIN],
    [-2.5, 1.5, s * 10, 0.04, 3, 0.04],
    [2.5, 1.5, s * 10, 0.04, 3, 0.04],
    [0, 4, s * 10, 10, RAIL, RAIL],
    [0, 3, s * 10, 10, THIN, THIN],
  ],
})
function flank(s: number): Side {
  const side: Side = { facing: [s, 0], glass: [], mesh: [], steel: [] }
  const x = s * 5
  for (const e of [1, -1]) {
    side.glass.push([x, e * 10, x, e * 8, 0, 3], [x, e * 8, x, e * 6, 0, 2])
    side.mesh.push([x, e * 10, x, e * 8, 3, 4], [x, e * 8, x, e * 6, 2, 3], [x, e * 6, x, e * 1.1, 0, 3])
    side.steel.push(
      [x, 2, e * 8, POST, 4, POST],
      [x, 1.5, e * 6, POST, 3, POST],
      [x, 1.5, e * 3.5, POST * 0.7, 3, POST * 0.7],
      [x, 1.5, e * 1.1, POST, 3, POST],
      [x, 4, e * 9, RAIL, RAIL, 2],
      [x, 3, e * 9, THIN, THIN, 2],
      [x, 3, e * 4.55, RAIL, RAIL, 6.9],
      [x, 2, e * 7, THIN, THIN, 2],
    )
  }
  return side
}

function panels(list: Panel[]) {
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  list.forEach(([x0, z0, x1, z1, low, high], i) => {
    const length = Math.hypot(x1 - x0, z1 - z0)
    position.push(x0, low, z0, x1, low, z1, x1, high, z1, x0, high, z0)
    uv.push(0, low, length, low, length, high, 0, high)
    const k = i * 4
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
/** Polished edges on every 2 m sheet of glass. */
function sheets(list: Panel[]) {
  const points: number[] = []
  for (const [x0, z0, x1, z1, low, high] of list) {
    const count = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2)
    const at = (i: number) => [x0 + ((x1 - x0) * i) / count, z0 + ((z1 - z0) * i) / count]
    for (let i = 0; i <= count; i++) {
      const [x, z] = at(i)
      points.push(x, low, z, x, high, z)
      if (i === count) continue
      const [nextX, nextZ] = at(i + 1)
      points.push(x, high, z, nextX, high, nextZ)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  return geometry
}
function bars(list: Bar[], material: Material) {
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, list.length)
  const one = new Object3D()
  list.forEach(([x, y, z, w, h, d], i) => {
    one.position.set(x, y, z)
    one.scale.set(w, h, d)
    one.updateMatrix()
    mesh.setMatrixAt(i, one.matrix)
  })
  return mesh
}
function slab() {
  const x = 6.1
  const z = 11.1
  const shape = new Shape()
  shape.moveTo(-x + 1, -z)
  shape.lineTo(x - 1, -z)
  shape.quadraticCurveTo(x, -z, x, -z + 1)
  shape.lineTo(x, z - 1)
  shape.quadraticCurveTo(x, z, x - 1, z)
  shape.lineTo(-x + 1, z)
  shape.quadraticCurveTo(-x, z, -x, z - 1)
  shape.lineTo(-x, -z + 1)
  shape.quadraticCurveTo(-x, -z, -x + 1, -z)
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.5,
    bevelEnabled: true,
    bevelSize: 0.09,
    bevelThickness: 0.09,
    bevelSegments: 3,
    curveSegments: 10,
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, -0.62, 0)
  return geometry
}
const matt = (options: Parameters<typeof surface>[0]) => surface({ roughness: 0.95, ...options })

function builder(scene: Scene, textures: Textures) {
  const base = slab()
  const floor = new PlaneGeometry(10, 20).rotateX(-Math.PI / 2)
  const sides = [back(1), back(-1), flank(1), flank(-1)].map((side) => ({
    ...side,
    glassShape: panels(side.glass),
    meshShape: panels(side.mesh),
    edgeShape: sheets(side.glass),
  }))
  return (colour: string) => {
    const group = new Group()
    const plinth = new Mesh(base, matt({ color: NIGHT, roughness: 0.8 }))
    plinth.receiveShadow = true
    const turf = matt({ color: colour, map: textures.turf })
    const playing = new Mesh(floor, turf)
    playing.position.y = 0.012
    playing.receiveShadow = true
    const lines = new Mesh(
      floor,
      matt({
        map: textures.lines,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    )
    lines.position.y = 0.02
    lines.receiveShadow = true
    lines.renderOrder = 1
    group.add(plinth, playing, lines)

    const walls = sides.map((side) => {
      const see = { transparent: true, side: DoubleSide, depthWrite: false }
      const glass = surface({
        ...see,
        map: textures.glass,
        color: '#dcebff',
        opacity: 0.7,
        roughness: 0.1,
        emissive: '#9db8ff',
        emissiveIntensity: 0.3,
      })
      const mesh = surface({
        ...see,
        map: textures.cage,
        color: '#c9d4ff',
        opacity: 0.6,
      })
      const steel = surface({
        color: '#3a478f',
        roughness: 0.45,
        metalness: 0.3,
        transparent: true,
      })
      const edge = new LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })
      const parts = [
        bars(side.steel, steel),
        new Mesh(side.meshShape, mesh),
        new Mesh(side.glassShape, glass),
        new LineSegments(side.edgeShape, edge),
      ]
      parts.forEach((part, i) => {
        part.renderOrder = 4 + i
        group.add(part)
      })
      const [x, z] = side.facing
      return {
        facing: new Vector3(x, 0, z),
        middle: new Vector3(x * 5, 0, z * 10),
        glass,
        mesh,
        steel,
        edge,
        clear: 1,
      }
    })

    const under = new Mesh(floor, new MeshBasicMaterial({ map: textures.underside }))
    under.rotation.z = Math.PI
    under.position.y = -0.74
    const netShape = new PlaneGeometry(10, 0.9)
    const uv = netShape.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 0.9)
    const net = new Mesh(
      netShape,
      new MeshBasicMaterial({
        map: textures.net,
        transparent: true,
        opacity: 0.5,
        side: DoubleSide,
        depthWrite: false,
      }),
    )
    net.position.y = 0.46
    net.renderOrder = 3
    const tape = new Mesh(new BoxGeometry(10, 0.1, 0.07), matt({ color: CHALK }))
    tape.position.y = 0.9
    tape.castShadow = true
    const posts = bars(
      [
        [-5, 0.5, 0, 0.13, 1, 0.13],
        [5, 0.5, 0, 0.13, 1, 0.13],
      ],
      matt({ color: CHALK }),
    )
    group.add(under, net, tape, posts)
    scene.add(group)
    return { group, turf, walls, net: [net, tape, posts] }
  }
}

/** Four more courts, in the colours real ones come in. */
const AWAY: [colour: string, x: number, y: number, z: number, turn: number][] = [
  ['#1F9D68', -30, 3, -13, 0.35],
  ['#E0633A', -27, -4, 21, -0.3],
  ['#8A5BF0', 5, -8, -35, 0.25],
  ['#E85C97', -58, 9, 4, 0.1],
]
export function createCourts(scene: Scene, textures: Textures, clock: Clock) {
  const build = builder(scene, textures)
  const main = build(BLUE)
  const turf = new Color(BLUE)
  const away = AWAY.map(([colour, x, y, z, turn]) => {
    const court = build(colour)
    court.group.position.set(x, y, z)
    court.group.rotation.y = turn
    court.group.visible = false
    return { ...court, home: new Vector3(x, y, z) }
  })
  const all = [main, ...away]
  const towards = new Vector3()
  const facing = new Vector3()
  return {
    main,
    away,
    paint: (colour: string) => void turf.set(colour),
    /** `shown` is how far the away courts have risen, 0 to 1. */
    step(shown: number, camera: Camera) {
      main.turf.color.lerp(turf, clock.still ? 1 : ease(clock.dt, 9))
      away.forEach(({ group, home }, i) => {
        const k = clamp(shown * 1.5 - i * 0.14, 0, 1)
        const up = slowDown(k)
        const bob = clock.still ? 0 : Math.sin(clock.now * 0.6 + i * 1.7) * 0.35
        group.visible = k > 0.01
        group.position.set(home.x, home.y - (1 - up) * 26 + bob, home.z)
        group.scale.setScalar(0.4 + 0.6 * up)
      })
      // Walls between you and the players turn see-through.
      const fade = clock.still ? 1 : ease(clock.dt, 7.7)
      for (const { group, walls } of all) {
        if (!group.visible) continue
        for (const wall of walls) {
          towards.copy(wall.middle)
          group.localToWorld(towards)
          towards.subVectors(camera.position, towards).normalize()
          facing.copy(wall.facing).transformDirection(group.matrixWorld)
          const near = facing.dot(towards) > 0.04
          wall.clear += ((near ? 0.34 : 1) - wall.clear) * fade
          const k = wall.clear
          wall.glass.opacity = 0.72 * (k < 0.5 ? k * 0.8 : k)
          wall.edge.opacity = k * 0.85
          wall.mesh.opacity = 0.62 * k * (near ? 0.55 : 1)
          wall.steel.opacity = Math.min(1, k * 1.05) * (near ? 0.8 : 1)
        }
      }
    },
  }
}
export type Courts = ReturnType<typeof createCourts>
