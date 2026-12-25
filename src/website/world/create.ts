// The 3D court behind the page. Loaded after the words, and only where the
// browser can draw it. See types.ts for what everything does.
import { PCFShadowMap, Scene, WebGLRenderer } from 'three'
import { createBalls } from './balls'
import { createCamera } from './camera'
import { createClock } from './clock'
import { createCourts } from './courts'
import { createDust } from './dust'
import { createLabels } from './labels'
import { createLights } from './lights'
import { createPainting } from './painting'
import { createPlayers } from './players'
import { createQuality } from './quality'
import { createSilverware } from './silverware'
import { createSky } from './sky'
import { createTextures } from './textures'
import { ease, seeded } from './tools'
import type { Pane, Stage } from './types'

function createRenderer() {
  const canvas = document.createElement('canvas')
  // Asked for here first, because three.js reports a missing context as an error.
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!context) return null
  try {
    return new WebGLRenderer({ canvas, context, antialias: true })
  } catch {
    return null
  }
}

/** Null without WebGL 2. The page then keeps its flat colours and every demo still runs. */
export function createStage(): Stage | null {
  const renderer = createRenderer()
  if (!renderer) return null
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const less = matchMedia('(prefers-reduced-motion: reduce)')
  const clock = createClock(less.matches)
  const quality = createQuality()
  const random = seeded(11)
  const scene = new Scene()
  const textures = createTextures(random)
  const camera = createCamera(clock)
  const centre = (): [number, number] => {
    const [x, y] = camera.project(0, 0, 0)
    return [x, y]
  }
  const sky = createSky(clock, centre)
  scene.add(sky.mesh)
  const courts = createCourts(scene, textures, clock)
  const court = courts.main.group
  const lights = createLights(scene, court, clock)
  const dust = createDust(scene, textures, clock, random)
  const players = createPlayers(court, clock, dust)
  const balls = createBalls(scene, court, textures, clock, players, dust)
  const painting = createPainting(court, clock)
  const silverware = createSilverware(court, courts.main.net, clock, dust, camera.shake)
  const labels = createLabels(clock, camera)

  // Prepare hidden things too, so the first cup or rainstorm doesn't stutter.
  renderer.compile(scene, camera.lens)

  const canvas = renderer.domElement
  canvas.className = 'rw-court'
  const S = { flood: 0, away: 0, light: 1 }
  const move = { flip: 0, spin: 0, y: 0 }
  let host: HTMLElement | null = null
  let pane: Pane | null = null
  let onFrame: Parameters<Stage['onFrame']>[0] = null
  let afterFrame: Parameters<Stage['afterFrame']>[0] = null
  let onResize: Parameters<Stage['onResize']>[0] = null
  let away = 0
  let last = 0
  let frames = 0
  let request = 0
  let resized = false
  let inView = true
  let lost = false

  function fit() {
    if (!host) return
    resized = false
    clock.width = host.clientWidth || 1
    clock.height = host.clientHeight || 1
    camera.resize()
    renderer!.setPixelRatio(quality.ratio)
    renderer!.setSize(clock.width, clock.height, false)
    onResize?.(clock.width, clock.height)
  }
  // Resizing empties the canvas, so wait until just before the next draw.
  const sizes = new ResizeObserver(() => {
    resized = true
  })
  const views = new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting
  })

  /**
   * With a phone on the page, the court is drawn behind that phone's clear
   * screen with its own background. While both are fading it's drawn twice.
   */
  function draw() {
    const { shadowMap } = renderer!
    const { ratio } = quality
    const { lens } = camera
    if (quality.easy) {
      lights.sun.shadow.autoUpdate = false
      lights.sun.shadow.needsUpdate ||= frames % 2 === 0
    } else lights.sun.shadow.autoUpdate = true
    sky.use('page', 1, ratio)
    if (!pane) return renderer!.render(scene, lens)
    if (pane.solo) {
      // Everything but the sky lives inside the phone.
      lens.layers.set(1)
      shadowMap.autoUpdate = false
    }
    renderer!.render(scene, lens)
    lens.layers.set(0)
    shadowMap.autoUpdate = pane.solo
    renderer!.setScissor(pane.x, clock.height - pane.y - pane.h, pane.w, pane.h)
    renderer!.setScissorTest(true)
    renderer!.autoClearColor = false
    sky.use('phone', pane.k, ratio)
    renderer!.render(scene, lens)
    renderer!.setScissorTest(false)
    renderer!.autoClearColor = true
    shadowMap.autoUpdate = true
  }

  function frame(at: number) {
    // Taken off the page. mount() starts it again.
    request = host?.isConnected ? requestAnimationFrame(frame) : 0
    const seconds = Math.max(0, (at - last) / 1000)
    last = at
    if (!request || document.hidden) return
    if (resized) fit()
    frames++
    clock.advance(seconds)
    onFrame?.(clock.dt)
    if (!inView) return
    if (quality.step(seconds)) {
      renderer!.setPixelRatio(quality.ratio)
      renderer!.setSize(clock.width, clock.height, false)
    }
    camera.follow()
    away += (S.away - away) * (clock.still ? 1 : ease(clock.dt, 5.5) * 0.8)
    court.position.y = clock.still ? 0 : Math.sin(clock.now * 0.7) * 0.16 + move.y
    court.rotation.z = move.flip * Math.PI * 2
    court.rotation.y = move.spin * Math.PI * 2
    camera.place()
    lights.step(S)
    courts.step(away, camera.lens)
    players.step(camera.lens.position, camera.now.el)
    balls.step()
    dust.step()
    silverware.step()
    if (lost) {
      labels.hide()
      host!.style.backgroundColor = sky.flat
    } else {
      labels.step(players.everyone, court.position.y, !move.flip && !move.spin && !move.y)
      draw()
    }
    afterFrame?.()
  }

  // Phones drop graphics under pressure. The words stay readable on a flat
  // colour, and three.js uploads everything again if the court comes back.
  canvas.addEventListener('webglcontextlost', () => {
    lost = true
    canvas.style.visibility = 'hidden'
  })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    canvas.style.visibility = ''
    if (host) host.style.backgroundColor = ''
    lights.sun.shadow.needsUpdate = true
  })
  less.addEventListener('change', () => {
    clock.still = less.matches
    if (!clock.still) return
    clock.settle()
    camera.settle()
    players.settle()
    balls.play(null)
    balls.rain(0)
  })
  addEventListener(
    'pointermove',
    (e) => camera.lean((e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2),
    { passive: true },
  )

  const stage: Stage = {
    get still() {
      return clock.still
    },
    get live() {
      return !lost
    },
    get cameraWidth() {
      return camera.now.w
    },
    S,
    move,
    size: () => [clock.width, clock.height],
    mount(next) {
      if (host) {
        sizes.unobserve(host)
        views.unobserve(host)
        host.style.backgroundColor = ''
      }
      host = next
      inView = true
      next.appendChild(canvas)
      next.appendChild(labels.layer)
      sizes.observe(next)
      views.observe(next)
      fit()
      if (request) return
      last = performance.now()
      request = requestAnimationFrame(frame)
    },
    onFrame(f) {
      onFrame = f
    },
    afterFrame(f) {
      afterFrame = f
    },
    onResize(f) {
      onResize = f
    },

    view: camera.aim,
    stiff(rate) {
      camera.stiff = rate
    },
    drift(k) {
      camera.drift = k
    },
    shake: (k = 1) => camera.shake(k),
    project(p, away) {
      const home = away === undefined ? null : courts.away[away]?.group.position
      return camera.project(p[0] + (home?.x ?? 0), p[1] + (home?.y ?? 0), p[2] + (home?.z ?? 0))
    },
    awayAt(index) {
      const { x, y, z } = courts.away[index]?.home ?? { x: 0, y: 0, z: 0 }
      return [x, y, z]
    },

    setSky: sky.change,
    mixSky: sky.mix,
    scroll: sky.scroll,
    paneSky: sky.changePhone,
    pane(next) {
      pane = next
      labels.frame(next)
    },
    turf: courts.paint,

    stand: players.stand,
    hold: players.hold,
    drop: players.drop,
    jump: players.jump,
    spin: players.spin,
    squash: players.squash,
    says: labels.says,
    lanes: labels.lanes,

    paint: painting.paint,
    sign: painting.sign,
    tally: balls.tally,
    podium: silverware.podium,
    award: silverware.award,
    rain: balls.rain,
    burst: dust.burst,
    play: balls.play,
    fly: balls.fly,
    scrub: balls.scrub,
    big: balls.size,

    clear() {
      balls.away()
      painting.paint(null, null)
      painting.sign(null)
      silverware.podium(null)
      silverware.award(null)
      labels.quiet()
      players.release()
      players.stand({})
      S.away = 0
    },
  }
  return stage
}
