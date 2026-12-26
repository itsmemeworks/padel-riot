import { portraits, png, section } from './cards'
import { courtLayout } from './court-layout'
import { sitePrefix } from './edition'
import { tr, locale } from './language'
import type { Proof, Look } from './proof-data'
const plates: Record<string, string> = import.meta.env
  ? import.meta.glob<string>('../design/assets/court/*.webp', {
      query: '?url',
      import: 'default',
      eager: true,
    })
  : {}
// The downloadable demo inlines every asset into a classic script. A URL
// relative to import.meta.url has no module base in that build.
export const grain = import.meta.env
  ? import.meta.glob<string>('../design/assets/grain.png', {
      query: '?url',
      import: 'default',
      eager: true,
    })['../design/assets/grain.png']
  : ''

export async function load(src: string) {
  const art = new Image()
  art.src = src
  await art.decode()
  return art
}
type Pen = CanvasRenderingContext2D
const font = (px: number, title = false) =>
  (title ? '400 ' : '800 ') + px + 'px ' + (title ? 'Anton' : 'DM') + ', sans-serif'
export const big = (s: string) => s.toLocaleUpperCase(locale())
export function fit(
  p: Pen,
  s: string,
  x: number,
  y: number,
  max: number,
  px: number,
  ink: string,
  align: CanvasTextAlign = 'left',
  title = false,
) {
  p.font = font(px, title)
  p.textBaseline = 'alphabetic'
  p.textAlign = align
  const metrics = p.measureText(s)
  p.fillStyle = ink
  p.fillText(s, x, y + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2, max)
}
export function lines(
  p: Pen,
  s: string,
  x: number,
  y: number,
  w: number,
  h: number,
  px: number,
  ink: string,
  title = false,
  align: 'left' | 'center' = 'left',
) {
  const lead = title ? 1.065 : 1.28
  let out: string[] = []
  while (px >= 8) {
    p.font = font(px, title)
    out = ['']
    for (const word of s.split(/\s+/)) {
      const i = out.length - 1,
        trial = (out[i] + ' ' + word).trim()
      if (out[i] && p.measureText(trial).width > w) out.push(word)
      else out[i] = trial
    }
    if (out.length * px * lead <= h && out.every((line) => p.measureText(line).width <= w)) break
    px -= 0.5
  }
  out.forEach((l, i) =>
    fit(p, l, align === 'center' ? x + w / 2 : x, y + px * lead * (i + 0.5), w, px, ink, align, title),
  )
  return out.length * px * lead
}
export function stamp(p: Pen, m: number[], index: number, value: number, ink: string) {
  // Project the visible glyph at the centre of its half. Faces stay upright.
  const point = (x: number, y: number) => {
    const d = m[3] * x + m[7] * y + m[15]
    return { x: (m[0] * x + m[4] * y + m[12]) / d, y: (m[1] * x + m[5] * y + m[13]) / d }
  }
  const z = index === 0 ? 300 : 100
  const mid = point(100, z),
    right = point(100, z - 65),
    bottom = point(165, z)
  p.save()
  p.transform(
    (right.x - mid.x) / 65,
    (right.y - mid.y) / 65,
    (bottom.x - mid.x) / 65,
    (bottom.y - mid.y) / 65,
    mid.x,
    mid.y,
  )
  fit(p, String(value), 0, 0, 128, 142, ink, 'center', true)
  p.restore()
}
export async function drawProof(d: Proof, look: Look, night: boolean, tall: boolean, thumb = false) {
  const root = getComputedStyle(document.documentElement)
  const colour = (token: string) => root.getPropertyValue('--pr-c-' + token).trim()
  const navy = colour('night'),
    chalk = colour('chalk'),
    lime = colour('lime')
  const num = look === 'numbers',
    press = look === 'page'
  const win = d.kind === 'won',
    lost = d.kind === 'lost'
  const sky = win ? lime : lost ? colour('sky-orange') : colour('lilac')
  const dark = night || num,
    bg = night ? navy : num ? colour('violet') : press ? chalk : sky
  const ink = dark ? chalk : navy,
    pop = night ? sky : num ? lime : navy
  const frame = courtLayout(
    'side',
    'wall',
    win ? 'court' : lost ? 'agree' : 'draw',
    night,
    320,
    4,
    2.15,
    win ? 'blue' : lost ? 'green' : 'violet',
  )
  const [brand, noise, faces, plate] = await Promise.all([
    load(sitePrefix + '/wordmark-line-on-' + (dark ? 'dark' : 'light') + '.svg'),
    load(grain),
    portraits([...d.who]),
    num ? null : load(plates['../design/assets/court/' + frame.key + '.webp']),
    document.fonts.load('400 42px Anton'),
    document.fonts.load('800 18px DM'),
  ])
  const w = 360,
    h = tall ? 640 : 360,
    scale = thumb ? 1 : 3
  const c = document.createElement('canvas')
  c.width = w * scale
  c.height = h * scale
  const p = c.getContext('2d')!
  p.scale(scale, scale)
  p.imageSmoothingQuality = 'high'
  function fill(x: number, y: number, w: number, h: number, colour: string) {
    p.fillStyle = colour
    p.fillRect(x, y, w, h)
    p.save()
    p.beginPath()
    p.rect(x, y, w, h)
    p.clip()
    for (let i = x; i < x + w; i += 220)
      for (let j = y; j < y + h; j += 220) p.drawImage(noise, i, j, 220, 220)
    p.restore()
  }
  fill(0, 0, w, h, bg)
  function mark(x: number, y: number, height: number) {
    p.drawImage(brand, x, y, (height * 740.3) / 204, height)
  }
  function court(x: number, y: number, w: number, h: number) {
    if (!plate) return
    const factor = Math.min(w / 320, h / frame.height)
    p.save()
    p.translate(x + (w - 320 * factor) * 0.5, y + (h - frame.height * factor) * 0.5)
    p.scale(factor, factor)
    p.drawImage(plate, 0, 0, 320, frame.height)
    for (const i of [0, 1]) stamp(p, frame.surface, i, d.sets[i], colour('white'))
    frame.targets.forEach(({ x, y, size, below }, i) => {
      if (!d.who[i]) return
      const r = size * 0.5
      p.save()
      p.translate(x, y - r)
      p.scale(0.4, 0.4)
      faces[i](p, 0, 0, r / 0.4, navy)
      p.restore()
      const txt = d.who[i].name
      p.font = font(14)
      const width = Math.min(89, p.measureText(txt).width + 17)
      const start = Math.max(0, Math.min(x - width / 2, 320 - width))
      const top = below ? y + 3 : y - size - 26
      section(p, start, top, width, 23, 7, navy)
      fit(p, txt, start + width / 2, top + 11, width - 11, 14, chalk, 'center')
    })
    if (d.caption) {
      const text = '“' + d.caption + '”'
      p.font = font(15)
      const width = Math.min(137, p.measureText(text).width + 17)
      section(p, 160 - width / 2, 14, width, 23, 8, chalk)
      fit(p, text, 160, 25, width - 10, 15, navy, 'center')
    }
    p.restore()
  }
  if (!press) {
    mark(18, 16, 24)
    fit(p, d.date, 342, 28, 184, 14, ink, 'right')
  }
  if (num) {
    const row = (h - (d.caption ? 90 : 58)) / 2
    for (const i of [0, 1]) {
      const middle = 43 + row * (i + 0.5)
      if (i) {
        p.save()
        p.globalAlpha = 0.3
        section(p, 18, middle - row / 2, 324, 2.5, 1, ink)
        p.restore()
      }
      for (const j of [0, 1]) {
        const face = faces[i * 2 + j]
        if (!face) continue
        p.save()
        p.translate(36 + j * 26, middle - 21)
        p.scale(0.48, 0.48)
        face(p, 0, 0, 38, navy)
        p.restore()
      }
      lines(p, d.teams[i], 18, middle + (faces.length ? 6 : -14), 93, 54, 14, ink)
      const n = d.score.sets.length,
        cell = 227 / n
      d.score.sets.forEach((s, j) => {
        const high = s[i] > s[1 - i]
        p.save()
        if (!high) p.globalAlpha = 0.64
        fit(
          p,
          String(s[i]),
          115 + (j + 0.5) * cell,
          middle,
          cell - 5,
          Math.min(tall ? 150 : 122, cell * (s[i] > 9 ? 1 : 1.85)),
          high ? pop : ink,
          'center',
          true,
        )
        p.restore()
      })
    }
    if (d.caption) fit(p, '“' + d.caption + '”', 18, h - 28, 324, 17, ink)
  } else if (press) {
    section(p, 16, 14, 328, 4, 0, ink)
    fit(p, big(tr('The Back Page')), 16, 34, 184, 23, ink, 'left', true)
    fit(p, d.date, 344, 39, 135, 13, ink, 'right')
    section(p, 16, 53, 328, 2, 0, ink)
    const bottom =
      66 + lines(p, big(d.news), 16, 65, 328, tall ? 193 : 151, tall ? 60 : 47, pop, true) + 10
    const half = tall ? 328 : 181
    const room = h - bottom - 16,
      box = tall ? Math.min(215, room * 0.59) : room
    p.save()
    p.beginPath()
    p.roundRect(16, bottom, half, box, 7)
    p.clip()
    fill(16, bottom, half, box, night ? colour('night-raised') : colour('pink'))
    court(19, bottom + 6, half - 6, box - 12)
    p.restore()
    const x = tall ? 16 : 209,
      y = tall ? bottom + box + 10 : bottom
    lines(p, d.blurb, x, y, 344 - x, h - 41 - y, tall ? 19 : 13.5, ink)
    mark(x, h - 33, 19)
  } else {
    lines(p, big(d.title), 18, tall ? 65 : 49, 324, tall ? 242 : 99, tall ? 74 : 45, pop, true)
    court(10, tall ? 291 : 145, 340, h - (tall ? 354 : 193))
    fit(p, d.line, 18, h - 32, d.ribbon ? 215 : 324, 34, pop, 'left', true)
    if (d.ribbon) {
      p.save()
      p.translate(292, h - 33)
      p.rotate(-0.07)
      section(p, -51, -17, 102, 34, 8, night ? lime : navy)
      fit(p, big(d.ribbon), 0, 0, 89, 19, night ? navy : lime, 'center', true)
      p.restore()
    }
  }
  return png(c, 'padel-riot')
}
