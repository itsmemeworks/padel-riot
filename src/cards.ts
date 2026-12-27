import { quantity } from './quantities'
import { paint, court, scorecard, avatarTint, avatarInk } from './design'
import { sitePrefix } from './edition'
import { tr } from './language'
import type { Player, Score } from '../shared/model.js'
import { resultMoment, type Moment } from '../shared/moments.js'

export function caption({ reason }: Moment) {
  switch (reason) {
    case 'comeback':
      return tr('Lost the first set. Won the argument.')
    case 'draw':
      return tr('All square. Same time next week?')
    case 'breaker':
      return tr('Settled by a match tie-break.')
    case 'decider':
      return tr('All the way to a deciding set.')
    case 'straight':
      return tr('Straight sets. Absolutely no gloating.')
    case 'timed':
      return tr('Time called. Scores in.')
    default:
      return tr('Final score')
  }
}
type Pen = CanvasRenderingContext2D
const lime = paint.ball
const white = paint.white
const ink = paint.shareInk
export type Face = Pick<Player, 'name' | 'photo' | 'avatar' | 'colour'> & { number?: number }
export function face(p?: Player): Face {
  return {
    name: p?.courtName || p?.name || tr('Former player'),
    photo: p?.photo,
    avatar: p?.avatar,
    colour: p?.colour,
  }
}
function picture(src: string) {
  return new Promise<HTMLImageElement | undefined>((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(undefined)
    image.src = src
  })
}
// Use the same portrait sheet as the UI, including the data URL in an offline demo.
function spriteURL() {
  const probe = document.createElement('span')
  probe.className = 'avatar club-portrait'
  probe.setAttribute('aria-hidden', 'true')
  document.body.appendChild(probe)
  const url = getComputedStyle(probe).backgroundImage
  probe.remove()
  return url.match(/^url\(["']?(.*?)["']?\)$/)?.[1]
}
export async function portraits(faces: Face[]) {
  const source = faces.some((p) => !p.photo && p.avatar !== undefined) ? spriteURL() : undefined
  const sprite = source ? picture(source) : undefined
  await Promise.allSettled([document.fonts.load('400 80px Anton'), document.fonts.load('800 40px DM')])
  return Promise.all(
    faces.map(async (p) => {
      const photo = !!p.photo?.startsWith('data:image/')
      const image = photo ? await picture(p.photo!) : p.avatar !== undefined ? await sprite : undefined
      return (pen: Pen, x: number, y: number, r: number, edge = white) => {
        pen.save()
        pen.fillStyle = edge
        pen.beginPath()
        pen.arc(x, y, r + 4, 0, 2 * Math.PI)
        pen.fill()
        pen.beginPath()
        pen.arc(x, y, r, 0, 2 * Math.PI)
        pen.clip()
        if (image) {
          const n = photo ? 1 : 3
          const size = Math.min(image.naturalWidth, image.naturalHeight) / n
          const s = photo ? 0 : p.avatar!
          pen.drawImage(
            image,
            (s % 3) * size,
            Math.floor(s / 3) * size,
            size,
            size,
            x - r,
            y - r,
            2 * r,
            2 * r,
          )
        } else {
          pen.fillStyle = avatarTint(p.colour ?? (p.number ? p.number - 1 : undefined))
          pen.fillRect(x - r, y - r, 2 * r, 2 * r)
          fit(
            pen,
            p.number
              ? String(p.number)
              : p.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => Array.from(w)[0] || '')
                  .join('')
                  .toUpperCase(),
            x,
            y + 1,
            r * 0.94,
            r * 1.62,
            avatarInk,
            'center',
          )
        }
        pen.restore()
      }
    }),
  )
}
export function fit(
  p: Pen,
  s: string,
  x: number,
  y: number,
  px: number,
  w: number,
  color = white,
  align: CanvasTextAlign = 'left',
  display = false,
) {
  p.font = (display ? '400 ' : '800 ') + px + 'px ' + (display ? 'Anton' : 'DM') + ', sans-serif'
  const width = p.measureText(s).width
  if (width > w)
    p.font =
      (display ? '400 ' : '800 ') +
      Math.max(19, Math.floor((px * w) / width)) +
      'px ' +
      (display ? 'Anton' : 'DM') +
      ', sans-serif'
  p.fillStyle = color
  p.textAlign = align
  p.textBaseline = 'middle'
  const metrics = p.measureText(s)
  const center = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
  p.fillText(s, x, Math.round(y + (Number.isFinite(center) ? center : 0)), w)
}
export function section(p: Pen, x: number, y: number, w: number, h: number, r: number, fill: string) {
  p.fillStyle = fill
  p.beginPath()
  p.roundRect(x, y, w, h, r)
  p.fill()
}
export function png(c: HTMLCanvasElement, name: string) {
  return new Promise<File>((resolve, reject) =>
    c.toBlob(
      (b) =>
        b ? resolve(new File([b], name + '.png', { type: 'image/png' })) : reject(new Error('PNG')),
      'image/png',
    ),
  )
}
// Keep the vector's original aspect ratio. The same source is embedded in
// offline copies, so exported cards still have a mark without a connection.
export async function cardWordmark(p: Pen, x: number, top: number, width: number) {
  const art = await picture(sitePrefix + '/wordmark-stacked-on-dark.svg')
  if (!art) throw new Error('PNG')
  p.drawImage(art, x, top, width, (width * 235.2) / 448.9)
}
export function cardInk(palette?: string, night = false) {
  const [club, bright] = (
    {
      mint: [court.mintDeep, court.mintLight],
      electric: [court.electricDeep, court.electricLight],
      clay: [court.clayDeep, court.clayLight],
      violet: [court.violetDeep, court.violetLight],
    } as Record<string, string[]>
  )[palette || ''] || [court.baseDeep, lime]
  return { deep: night ? ink : club, bright, club }
}

export async function resultImage(
  faces: Face[],
  score: Score,
  palette?: string,
  night = false,
  line = '',
) {
  const { deep, bright: lime, club } = cardInk(palette, night)
  const d = resultMoment(score)
  const c = document.createElement('canvas')
  c.width = c.height = 1080
  const p = c.getContext('2d')!
  const draw = await portraits(faces)
  p.fillStyle = ink
  p.fillRect(0, 0, 1080, 1080)
  p.fillStyle = deep
  p.fillRect(0, 0, 1080, 910)
  p.lineWidth = 3
  p.strokeStyle = scorecard.rule
  for (let n = 0; n < 8; n++) {
    p.beginPath()
    p.arc(1100, -125, 340 + n * 58, 0, Math.PI * 2)
    p.stroke()
  }
  await cardWordmark(p, 69, 39, 230)
  section(p, 659, 66, 355, 76, 38, lime)
  fit(
    p,
    (score.timed ? tr('Timed finish') : tr('Final score')).toUpperCase(),
    836,
    104,
    33,
    310,
    ink,
    'center',
  )
  if (line) fit(p, line, 74, 209, 41, 455, lime, 'left')
  const cols = score.sets.map((_, i) => 921 - (score.sets.length - 1 - i) * 138)
  cols.forEach((x, i) =>
    fit(
      p,
      score.tiebreak && i === 2 ? 'TB' : tr('Set {0}', i + 1).toUpperCase(),
      x,
      209,
      27,
      120,
      white,
      'center',
    ),
  )
  for (let team = 0; team < 2; team++) {
    const top = 245 + 287 * team
    const win = team === d.winner
    section(p, 60, top, 960, 264, 38, win ? scorecard.won : scorecard.lost)
    const color = win ? ink : white
    if (win) section(p, 60, top + 54, 12, 156, 6, lime)
    for (let j = 0; j < 2; j++) {
      const i = team * 2 + j,
        y = top + 75 + 114 * j
      draw[i](p, 150, y, 44, win ? scorecard.wonEdge : scorecard.lostEdge)
      fit(p, faces[i].name, 222, y, 53, cols[0] - 306, color)
    }
    cols.forEach((x, i) => {
      const set = score.sets[i],
        v = set[team],
        won = v > set[1 - team]
      if (won) section(p, x - 59, top + 43, 118, 178, 24, win ? scorecard.wonSet : scorecard.lostSet)
      fit(
        p,
        String(v),
        x,
        top + 132,
        105,
        96,
        won ? (win ? club : lime) : win ? scorecard.winDetail : scorecard.loseDetail,
        'center',
        true,
      )
    })
  }
  section(p, 0, 848, 1080, 232, 0, lime)
  fit(p, caption(d), 540, 930, 53, 950, ink, 'center')
  const fact = quantity('{0} games', d.total) + (score.tiebreak ? '  ·  ' + tr('Match tie-break') : '')
  fit(p, fact, 540, 1007, 34, 920, ink, 'center')
  return png(c, 'Padel-Riot')
}
