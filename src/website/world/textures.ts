// Everything the court is made of, drawn once in the browser. No downloads.
import { RepeatWrapping, type Texture } from 'three'
import { LIME, NIGHT } from '../kit'
import { drawing, texture } from './tools'

const SAND = '#FFE9C2'
const repeat = (map: Texture, x: number, y: number) => {
  map.wrapS = map.wrapT = RepeatWrapping
  map.repeat.set(x, y)
  return map
}
function turf(random: () => number) {
  return drawing(512, 1024, (pen) => {
    const image = pen.createImageData(512, 1024)
    let p = 0
    for (let y = 0; y < 1024; y++)
      for (let x = 0; x < 512; x++, p += 4) {
        const band = Math.floor(y / 64) % 2 ? 7 : 0
        const shade = 196 + band + random() * 46 + ((x * 7 + y * 3) % 5) * 2
        image.data[p] = image.data[p + 1] = image.data[p + 2] = shade
        image.data[p + 3] = 255
      }
    pen.putImageData(image, 0, 0)
  })
}
/** White lines and drifting sand, worn away where people run. */
function lines(random: () => number) {
  const w = 1024
  const h = 2048
  const metre = w / 10
  const half = 7
  return drawing(w, h, (pen) => {
    pen.fillStyle = SAND
    for (let i = 0; i < 26; i++) {
      const x = random() * w
      const y = random() < 0.5 ? random() * h * 0.24 : random() * h
      const spread = 60 + random() * 170
      for (let k = 0; k < 420; k++) {
        const angle = random() * 6.283
        const d = spread * Math.sqrt(random()) * random()
        pen.globalAlpha = 0.12 + random() * 0.3
        pen.fillRect(x + Math.cos(angle) * d, y + Math.sin(angle) * d * 1.5, 2, 2)
      }
    }
    // Service lines 6.95 m from the net, and the centre line between them.
    pen.globalAlpha = 1
    pen.fillStyle = '#fff'
    pen.fillRect(0, 3.05 * metre - half, w, half * 2)
    pen.fillRect(0, h - 3.05 * metre - half, w, half * 2)
    pen.fillRect(w / 2 - half, 2.85 * metre, half * 2, h - 5.7 * metre)
    pen.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 9000; i++) {
      pen.globalAlpha = random() * 0.5
      pen.fillRect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 3)
    }
    pen.globalCompositeOperation = 'source-over'
    pen.fillStyle = SAND
    for (let i = 0; i < 5200; i++) {
      pen.globalAlpha = 0.1 + random() * 0.3
      pen.fillRect(random() * w, random() * h, 1.6, 1.6)
    }
  })
}
const wire = (size: number, width: number) =>
  drawing(size, size, (pen) => {
    pen.strokeStyle = '#fff'
    pen.lineWidth = width
    pen.strokeRect(0, 0, size, size)
  })
const glass = () =>
  drawing(256, 256, (pen) => {
    pen.fillStyle = 'rgba(190,222,255,.5)'
    pen.fillRect(0, 0, 256, 256)
    for (const [x, width, strength] of [
      [10, 50, 0.8],
      [78, 14, 0.7],
      [-120, 30, 0.6],
    ]) {
      pen.fillStyle = `rgba(255,255,255,${strength})`
      pen.beginPath()
      pen.moveTo(x, 256)
      pen.lineTo(x + width, 256)
      pen.lineTo(x + width + 130, 0)
      pen.lineTo(x + 130, 0)
      pen.fill()
    }
  })
const felt = (random: () => number) =>
  drawing(256, 128, (pen) => {
    pen.fillStyle = LIME
    pen.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 2600; i++) {
      pen.fillStyle = random() < 0.5 ? 'rgba(255,255,220,.35)' : 'rgba(140,170,10,.3)'
      pen.fillRect(random() * 256, random() * 128, 2, 2)
    }
    pen.strokeStyle = '#fff'
    pen.lineWidth = 8
    pen.beginPath()
    for (let x = 0; x <= 256; x++) pen.lineTo(x, 64 + Math.sin((x / 256) * Math.PI * 4) * 34)
    pen.stroke()
  })
const RACKET =
  'M36 26Q36 14 48 14H106C147 14 176 41 176 80S147 146 106 146H82V182Q82 194 70 194H48Q36 194 36 182Z'
const HOLES = [
  [88, 46],
  [126, 46],
  [68, 80],
  [107, 80],
  [146, 80],
  [88, 114],
  [126, 114],
]
/** Our racket on the underside, for whenever the court flips over. */
const underside = () =>
  drawing(700, 1400, (pen) => {
    pen.fillStyle = NIGHT
    pen.fillRect(0, 0, 700, 1400)
    pen.translate(350, 700)
    pen.rotate(-Math.PI / 2)
    pen.scale(4.3, 4.3)
    pen.rotate(0.157)
    pen.translate(-106, -104)
    pen.fillStyle = LIME
    pen.fill(new Path2D(RACKET))
    pen.fillStyle = NIGHT
    for (const [x, y] of HOLES) {
      pen.beginPath()
      pen.arc(x, y, 11, 0, 7)
      pen.fill()
    }
  })
const dot = () =>
  drawing(32, 32, (pen) => {
    pen.fillStyle = '#fff'
    pen.beginPath()
    pen.arc(16, 16, 13, 0, 7)
    pen.fill()
  })

export function createTextures(random: () => number) {
  return {
    turf: texture(turf(random)),
    lines: texture(lines(random)),
    cage: repeat(texture(wire(64, 7)), 3.2, 3.2),
    glass: repeat(texture(glass()), 0.25, 0.33),
    net: repeat(texture(wire(32, 3)), 5, 5),
    felt: texture(felt(random)),
    dot: texture(dot()),
    underside: texture(underside()),
  }
}
export type Textures = ReturnType<typeof createTextures>
