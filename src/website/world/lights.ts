// Daylight, and floodlights for the evening.
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  type Object3D,
  type Scene,
} from 'three'
import type { Clock } from './clock'
import { clamp, ease, surface } from './tools'

const DAY = new Color('#fff3d6')
const EVENING = new Color('#dfe6ff')

export function createLights(scene: Scene, court: Object3D, clock: Clock) {
  const around = new HemisphereLight('#ffffff', '#8792d8', 1.7)
  const sun = new DirectionalLight('#fff3d6', 2.3)
  sun.position.set(16, 26, 14)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    top: 15,
    bottom: -15,
    near: 5,
    far: 70,
  })
  // On the sky's layer too: otherwise drawing the sky alone would switch the
  // lights off and on, and every material would be set up again each frame.
  around.layers.enable(1)
  sun.layers.enable(1)
  scene.add(around, sun, sun.target)

  const pole = new CylinderGeometry(0.09, 0.13, 9, 8)
  const head = new BoxGeometry(0.7, 0.3, 1.5)
  const beam = new CylinderGeometry(0.5, 5.2, 9, 28, 1, true)
  beam.translate(0, -4.5, 0)
  const paint = surface({ color: '#3a478f', roughness: 0.5 })
  const glow = new MeshBasicMaterial({ color: '#ffffff' })
  // Only the far side has lamps, so they never stand between you and the match.
  const lamps = [8, -8].map((z, i) => {
    const group = new Group()
    const post = new Mesh(pole, paint)
    post.position.y = 4.4
    const lamp = new Mesh(head, glow)
    lamp.position.set(0.4, 8.9, 0)
    const strength = { value: 0 }
    const cone = new Mesh(
      beam,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        uniforms: { k: strength },
        vertexShader:
          'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader:
          'uniform float k; void main() { gl_FragColor = vec4(vec3(.85, .9, 1.), k * .085); }',
      }),
    )
    cone.position.copy(lamp.position)
    cone.rotation.z = 0.52
    cone.renderOrder = 8
    group.add(post, lamp, cone)
    group.position.set(-6.4, 0, z)
    group.visible = false
    court.add(group)
    return { group, strength, delay: 0.1 + i * 0.05 }
  })
  let flood = 0
  let light = 1
  return {
    sun,
    step(target: { flood: number; light: number }) {
      const k = clock.still ? 1 : ease(clock.dt, 5.5)
      flood += (target.flood - flood) * k
      light += (target.light - light) * k
      around.intensity = 1.1 * light + 0.75
      sun.intensity = 1.5 * light + 0.9 + flood * 0.6
      sun.color.lerpColors(DAY, EVENING, 1 - light)
      for (const lamp of lamps) {
        lamp.group.visible = flood > 0.02
        lamp.group.scale.y = clamp(flood * 1.4, 0.01, 1)
        lamp.strength.value = clamp(flood * 1.6 - 0.4 - lamp.delay, 0, 1)
      }
    },
  }
}
