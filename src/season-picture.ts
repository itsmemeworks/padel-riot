import type { SeasonCard } from './season-card'
import { tr } from './language'
import { section, png, portraits } from './cards'
import { big, grain, load, lines, fit } from './draw-proof'
import { sitePrefix } from './edition'
import cup from '../design/assets/cup.webp'
import spoon from '../design/assets/spoon.webp'
export async function seasonPicture(d: SeasonCard, { tall, night }: { tall: boolean; night: boolean }) {
  const [draw, logo, art, texture] = await Promise.all([
    portraits(d.rows.map((r) => r.person)),
    load(sitePrefix + '/wordmark-line-on-dark.svg'),
    load(d.spoon ? spoon : cup),
    load(grain),
    document.fonts.load('400 44px Anton'),
    document.fonts.load('800 20px DM'),
  ])
  const token = getComputedStyle(document.documentElement)
  const ink = (s: string) => token.getPropertyValue('--pr-c-' + s).trim()
  const h = tall ? 640 : 360,
    w = 360,
    navy = ink('night'),
    chalk = ink('chalk'),
    lime = ink('lime')
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = h * 3
  const p = canvas.getContext('2d')!
  p.scale(3, 3)
  p.imageSmoothingQuality = 'high'
  p.fillStyle = night ? navy : ink('violet')
  p.fillRect(0, 0, w, h)
  for (let i = 0; i < w; i += 220) for (let j = 0; j < h; j += 220) p.drawImage(texture, i, j, 220, 220)
  p.drawImage(logo, 16, 16, 90, (90 * logo.height) / logo.width)
  fit(p, d.stage, 344, 26, 211, 14, chalk, 'right')
  const long = d.rows.length > 14
  const start = !tall ? 152 : long ? 146 : 238
  lines(
    p,
    big(d.title),
    16,
    48,
    210,
    start - (d.line ? 78 : 60),
    tall && !long ? 60 : 43,
    night ? lime : chalk,
    true,
  )
  const size = Math.min(start - 38, 118)
  p.drawImage(art, 344 - size, 41, size, size)
  if (d.line) fit(p, d.line, 16, start - 16, 322, 15, chalk)
  section(p, 12, start, 336, h - start - 12, 18, night ? ink('raised') : navy)
  const row = (h - start - 32) / Math.max(d.rows.length, tall ? 8 : 5)
  const r = Math.min(18, row * 0.36)
  d.rows.forEach((v, i) => {
    const y = start + 10 + row * (i + 0.5)
    fit(p, String(v.place), 32, y, 23, Math.min(24, row * 0.66), chalk, 'center', true)
    draw[i](p, 68, y, r, night ? ink('raised') : navy)
    fit(p, v.person.name, 96, y, 107, Math.min(18, row * 0.61), chalk)
    fit(p, tr('{0} played', v.played), 296, y, 85, Math.min(13, row * 0.5), ink('quiet'), 'right')
    fit(p, String(v.points), 322, y, 29, Math.min(24, row * 0.67), lime, 'center', true)
  })
  return png(canvas, 'padel-riot-cup')
}
