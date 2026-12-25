// Numbers and names painted on the turf, a little worn like the rest of it.
import { Mesh, PlaneGeometry, type Object3D } from 'three'
import { CHALK } from '../kit'
import type { Clock } from './clock'
import { drawing, painted, slowDown, texture, withFont, surface } from './tools'

const WEAR = [1400, 860] as const
let worn: HTMLCanvasElement | undefined
/** Specks rubbed out of the paint. Drawn once, then used from a random corner. */
const wear = () =>
  (worn ??= drawing(...WEAR, (pen) => {
    for (let i = 0; i < 11800; i++) {
      pen.globalAlpha = Math.random() * 0.42
      pen.fillRect(
        Math.random() * WEAR[0],
        Math.random() * WEAR[1],
        1 + Math.random() * 4,
        1 + Math.random() * 4,
      )
    }
  }))

function board(width: number, height: number, size: number, metres: [number, number], over: number) {
  const canvas = drawing(width, height)
  const pen = canvas.getContext('2d')!
  const map = texture(canvas)
  const material = surface({
    map,
    transparent: true,
    depthWrite: false,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: over,
  })
  const mesh = new Mesh(new PlaneGeometry(...metres), material)
  mesh.rotation.set(-Math.PI / 2, 0, Math.PI / 2)
  mesh.renderOrder = 2
  mesh.receiveShadow = true
  mesh.visible = false
  let latest = 0
  return {
    mesh,
    material,
    write(text: string, colour: string) {
      const id = ++latest
      withFont(text, () => {
        if (id !== latest) return
        pen.globalCompositeOperation = 'source-over'
        pen.clearRect(0, 0, width, height)
        pen.fillStyle = colour
        pen.textAlign = 'center'
        pen.font = painted(size)
        const wide = (words: string) => (width - 35) / pen.measureText(words).width
        let lines = [text]
        let px = size * Math.min(1, wide(text))
        // A long name reads better on two lines, broken nearest its middle.
        const gaps = [...text.matchAll(/ /g)].map((gap) => gap.index)
        const gap = gaps.sort((a, b) => Math.abs(a - text.length / 2) - Math.abs(b - text.length / 2))[0]
        if (gap) {
          const pair = [text.slice(0, gap), text.slice(gap + 1)]
          const both = Math.min((height * 0.94) / 2.02, ...pair.map((words) => size * wide(words)))
          if (both > px * 1.1) [lines, px] = [pair, both]
        }
        pen.font = painted(px)
        lines.forEach((words, i) =>
          pen.fillText(words, width / 2, height / 2 + px * (0.43 + (i - (lines.length - 1) / 2) * 1.02)),
        )
        pen.globalCompositeOperation = 'destination-out'
        const x = Math.random() * (WEAR[0] - width)
        const y = Math.random() * (WEAR[1] - height)
        pen.drawImage(wear(), x, y, width, height, 0, 0, width, height)
        map.needsUpdate = true
      })
    },
  }
}

export function createPainting(court: Object3D, clock: Clock) {
  const halves = [1, -1].map((side) => {
    const half = { ...board(640, 860, 720, [5.7, 7.4], -3), shown: '' }
    half.mesh.position.set(-0.1, 0.03, side * 3.55)
    half.mesh.scale.set(1, 1.32, 1)
    court.add(half.mesh)
    return half
  })
  const name = board(1400, 420, 380, [17.5, 6.5625], -4)
  name.mesh.position.set(-0.1, 0.035, 0)
  court.add(name.mesh)
  return {
    paint(
      left: string | number | null,
      right: string | number | null,
      leftColour = CHALK,
      rightColour = CHALK,
      x = -0.1,
      scale = 1,
    ) {
      const words = [left, right].map((v) => (v === null ? '' : String(v)))
      const colours = [leftColour, rightColour]
      halves.forEach((half, i) => {
        half.mesh.position.x = x
        const text = words[i]
        const next = text && [text, colours[i], scale].join('|')
        if (next === half.shown) return
        const fresh = !half.shown
        half.shown = next
        half.mesh.visible = !!text
        if (!text) return
        half.write(text, colours[i])
        clock.tween(
          fresh ? 420 : 240,
          (t) => {
            if (half.shown !== next) return
            const k = (1 + (1 - t) * 0.35) * scale
            half.material.opacity = t
            half.mesh.scale.set(k, 1.32 * k, 1)
          },
          undefined,
          slowDown,
        )
      })
    },
    sign(text: string | null, colour = CHALK) {
      name.mesh.visible = !!text
      if (text) name.write(text, colour)
    },
  }
}
