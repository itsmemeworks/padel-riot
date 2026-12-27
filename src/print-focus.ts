import { avatarTint } from './design'
import { tr } from './language'
import type { Result } from '../shared/stats'
import { section, type portraits } from './cards'
import { fit, lines, big, load, stamp } from './draw-proof'
import { courtLayout } from './court-layout'
import { type printable } from './StatProof'
import court from '../design/assets/court/side-blue-day.webp'

// Values and labels must already be safe to publish. The renderer doesn't have the club.
export type Focus =
  | { type: 'player'; numbers: [string, string][]; form: Result[] }
  | { type: 'wall'; earned: boolean[] }
  | { type: 'medal'; index: number; holders: number }
  | { type: 'rivals' | 'pair' | 'carry' | 'teams'; scores: [number, number] }
  | { type: 'record'; count: number }
  | { type: 'guess'; total: number }

type Pen = CanvasRenderingContext2D
type Picture = ReturnType<typeof printable>
type Images = Awaited<ReturnType<typeof portraits>>
type Ink = (key: string) => string

/** Reuse the wall’s actual SVG plate and Lucide mark. Only trusted catalogue icons go here. */
async function badge(p: Pen, source: HTMLElement, token: Ink) {
  const shell = source.querySelector<HTMLElement>('.club-medal')!
  const metal = getComputedStyle(shell).getPropertyValue('--metal')
  const icon = shell.querySelector('svg:not(.medal-plate)')
  const draw = async (svg: SVGSVGElement, width: number) => {
    const copy = svg.cloneNode(true) as SVGSVGElement
    copy.setAttribute('width', '600')
    copy.setAttribute('height', '600')
    const markup = new XMLSerializer()
      .serializeToString(copy)
      .replaceAll('currentColor', token('night'))
      .replaceAll('var(--metal)', metal)
      .replaceAll('var(--pr-c-white)', token('white'))
    const picture = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup))
    p.drawImage(picture, 180 - width / 2, 130 - width / 2, width, width)
  }
  await draw(shell.querySelector<SVGSVGElement>('.medal-plate')!, 182)
  if (icon instanceof SVGSVGElement) await draw(icon, Number(icon.getAttribute('width')) * 1.82)
  else
    fit(p, shell.querySelector('b')?.innerText ?? '', 180, 130, 83, 67, token('night'), 'center', true)
}

export async function focusArt(
  p: Pen,
  d: Picture,
  draw: Images,
  ink: string,
  token: Ink,
  source: HTMLElement | null,
) {
  const f = d.focus
  const base = d.caption ? 371 : 394
  function face(i: number, x: number, y: number, r: number) {
    p.save()
    p.translate(x, y)
    p.scale(r / 52, r / 52)
    draw[i]?.(p, 0, 0, 52, token('night'))
    p.restore()
  }
  const title = () => lines(p, big(d.title), 19, 16, 322, 108, 44, ink, true)
  const foot = (s: string) => lines(p, s, 19, base - 33, 322, 33, 17, ink)
  const centre = (s: string, y: number, w: number, h: number, font = 16, bold = false) => {
    const count = Array.from(s).length
    if (count < 23) fit(p, s, 180, y, w, font, ink, 'center', bold)
    else lines(p, s, 180 - w / 2, y - h / 2, w, h, font, ink, bold, 'center')
  }
  if (d.kind === 'player') {
    // Echo the lines of the pass on the player page, even with no face or no results.
    p.save()
    p.globalAlpha = 0.11
    p.strokeStyle = ink
    p.lineWidth = 5
    p.stroke(new Path2D('M-30 326 96 38M396 320 244 38M-20 226H380M24 124H336M174 38 190 328'))
    p.restore()
    const { name, number } = d.group[0]
    fit(p, big(name), 180, 51, 320, number ? 48 : 68, ink, 'center', true)
    if (d.saying) centre(d.saying, 102, 320, 29, 17)
    const top = d.saying ? 122 : 94
    if (f?.type === 'player') {
      const bottom = base - 158
      face(0, 180, (top + bottom) / 2, (bottom - top) / 2 - 4)
      const pitch = 58
      f.form.forEach((result, i) => {
        const x = 180 + (i - (f.form.length - 1) / 2) * pitch
        const y = base - 124
        const fill = token(result === 'W' ? 'lime' : result === 'L' ? 'sky-orange' : 'lilac')
        section(p, x - 26, y - 26, 52, 52, 26, token('night'))
        section(p, x - 23, y - 23, 46, 46, 23, fill)
        fit(p, tr(result), x, y, 35, 26, token('night'), 'center', true)
      })
      f.numbers.forEach(([value, text], i) => {
        const x = 70 + i * 110
        fit(p, big(value), x, base - 60, 102, 41, ink, 'center', true)
        lines(p, text, x - 51, base - 32, 102, 32, 14, ink, false, 'center')
      })
    } else {
      const bottom = base - 85
      face(0, 180, (top + bottom) / 2, (bottom - top) / 2 - 4)
      centre(big(d.fact ?? ''), base - 36, 316, 72, 35, true)
    }
    return true
  }
  if (f?.type === 'teams') {
    const top = title() + 32
    const height = (base - top - 12) / 2
    f.scores.forEach((score, i) => {
      const y = top + i * (height + 12)
      const r = Math.min(43, (height - 44) / 2)
      section(p, 19, y, 322, height, 18, token(i ? 'mint' : 'sky-orange'))
      for (let j = 0; j < 2; j++) {
        const index = 2 * i + j
        const x = 73 + 101 * j
        face(index, x, y + (height - 26) / 2, r)
        fit(p, d.group[index].name, x, y + height - 17, 95, 16, token('night'), 'center')
      }
      fit(p, String(score), 277, y + height / 2, 99, height * 0.63, token('night'), 'center', true)
    })
    return true
  }
  if (f?.type === 'wall') {
    face(0, 64, 65, 42)
    lines(p, big(d.title), 122, 22, 218, 88, 38, ink, true)
    centre(big(d.fact ?? ''), 149, 322, 64, 35, true)
    const rows = Math.ceil(f.earned.length / 10)
    const pitch = Math.min(31, (base - 186) / rows)
    const r = pitch * 0.41
    f.earned.forEach((earned, i) => {
      const x = 180 + ((i % 10) - 4.5) * 32
      const y = 186 + (Math.floor(i / 10) + 0.5) * pitch
      p.save()
      if (earned) {
        section(p, x - r, y - r, 2 * r, 2 * r, r, token('night'))
        section(p, x - r + 1, y - r + 1, 2 * r - 2, 2 * r - 2, r, token('medal-gold'))
        p.translate(x, y)
        p.scale(r, r)
        p.fillStyle = token('night')
        p.fill(
          new Path2D('M0 -.7 .22 -.22 .7 -.2 .34 .12 .42 .6 0 .36 -.42 .6 -.34 .12 -.7 -.2 -.22 -.22Z'),
        )
      } else {
        p.globalAlpha = 0.35
        p.lineWidth = 2
        p.strokeStyle = ink
        p.beginPath()
        p.arc(x, y, r - 1, 0, 2 * Math.PI)
        p.stroke()
      }
      p.restore()
    })
    return true
  }
  if (f?.type === 'medal' && source) {
    await badge(p, source, token)
    centre(big(d.title), 262, 322, 67, 45, true)
    face(0, 46, base - 34, 24)
    fit(p, d.group[0].name, 83, base - 54, 248, 17, ink)
    lines(p, d.fact ?? '', 83, base - 40, 251, 44, 16, ink)
    return true
  }
  if (f?.type === 'rivals') {
    const top = title() + 16
    const h = base - top - 46
    const radius = Math.min(52, h * 0.22)
    f.scores.forEach((k, i) => {
      const x = 102 + i * 156
      face(i, x, top + radius + 6, radius)
      fit(p, String(k), x, top + h * 0.68, 144, h * 0.4, ink, 'center', true)
      fit(p, d.group[i].name, x, top + h - 4, 145, 17, ink, 'center')
    })
    foot(d.fact ?? '')
    return true
  }
  if (f?.type === 'pair') {
    const h = title() + 22
    const view = courtLayout('side', 'partners', 'teams', false, 360, 2, 2.2, 'blue')
    const picture = await load(court)
    const scale = Math.min(1, (base - 35 - h) / view.height)
    p.save()
    p.translate(180 * (1 - scale), h + (base - 35 - h - view.height * scale) / 2)
    p.scale(scale, scale)
    p.drawImage(picture, 0, 0, 360, view.height)
    f.scores.forEach((k, i) => {
      stamp(p, view.surface, i, k, token('chalk'))
      const target = view.targets[i]
      face(i, target.x, target.y, target.size / 2)
    })
    p.restore()
    foot(d.fact ?? '')
    return true
  }
  if (f?.type === 'carry') {
    const top = title() + 22
    const available = base - top - 116
    f.scores.forEach((k, i) => {
      const height = 49 + ((available - 49) * k) / 100,
        x = 55 + 142 * i
      section(p, x, base - 55 - height, 111, height, 10, avatarTint(d.group[i].colour))
      fit(p, k + '%', x + 55, base - 55 - height / 2, 98, 32, token('night'), 'center', true)
      face(0, x + (i ? 33 : 55), base - height - 85, 25)
      if (i) face(1, x + 80, base - height - 85, 23)
    })
    foot(d.fact ?? '')
    return true
  }
  if (f?.type === 'record') {
    const top = title() + 24,
      maxHeight = base - top - 98
    const n = d.entries.length
    const radius = Math.min(36, 148 / n)
    const colours = ['sky-orange', 'lilac', 'mint', 'pink', 'lime']
    const stacks = Math.min(f.count, 30)
    const gap = maxHeight / stacks
    d.entries.forEach(({ person }, i) => {
      const x = 19 + ((i + 0.5) * 322) / n
      face(i, x, top + 42, radius)
      if (n <= 6) fit(p, person.name, x, top + 87, 305 / n, 15, ink, 'center')
    })
    for (let i = 0; i < stacks; i++)
      section(p, 112, base - (i + 1) * gap, 136, gap * 0.84, Math.min(5, gap / 3), token(colours[i % 5]))
    if (f.count > 30)
      fit(p, String(f.count), 180, base - maxHeight / 2, 115, 68, token('night'), 'center', true)
    return true
  }
  if (f?.type === 'guess') {
    const y = title() + 22
    const who = d.entries[0]
    face(0, 66, y + 44, 42)
    fit(p, who.person.name, 121, y + 43, 221, 21, ink)
    fit(
      p,
      String(f.total),
      20,
      (y + 89 + base - 39) / 2,
      314,
      Math.min(172, base - y - 129),
      ink,
      'left',
      true,
    )
    foot(d.fact ?? '')
    return true
  }
  return false
}
