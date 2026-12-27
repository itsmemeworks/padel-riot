import { avatarTint } from './design'
import { section, type portraits } from './cards'
import { fit, lines, big, load, stamp } from './draw-proof'
import { courtLayout } from './court-layout'
import { type printable } from './StatProof'
import court from '../design/assets/court/side-blue-day.webp'

// Values and labels must already be safe to publish. The renderer doesn't have the club.
export type Focus =
  | { type: 'player'; numbers: [string, string][] }
  | { type: 'medal'; index: number; holders: number }
  | { type: 'rivals' | 'pair' | 'carry'; scores: [number, number] }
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
    const name = d.group[0].name
    const stack = Array.from(name).length > 4
    const size = stack ? 65 : 53
    const x = stack ? 180 : 279
    const y = stack ? 200 : 92
    fit(p, big(name), 19, 69, stack ? 322 : 188, d.group[0].number ? 48 : 79, ink, 'left', true)
    if (d.saying) lines(p, d.saying, 19, 113, stack ? 322 : 180, 28, 17, ink)
    face(0, x, stack ? y + 8 : y, size)
    if (f?.type === 'player') {
      f.numbers.forEach(([value, text], i) => {
        const x = 19 + i * 111
        fit(p, big(value), x, base - 61, 101, 41, ink, 'left', true)
        lines(p, text, x, base - 32, 100, 32, 14, ink)
      })
    }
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
