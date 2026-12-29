import { type Face, portraits, section, face } from './cards'
import { type Group, player } from './display'
import { fit, load, stamp } from './draw-proof'
import { type Fact, type Book } from './wrapped-year'
import { avatarTint } from './design'
import { courtLayout } from './court-layout'
import ball from '../design/assets/ball.webp'
import cup from '../design/assets/cup.webp'
import court from '../design/assets/court/side-blue-day.webp'
import { tr } from './language'

export type Identity = { names: boolean; faces: boolean }
type Pen = CanvasRenderingContext2D
export function inkToken(token: string) {
  const key = token.replace(/^var\(--pr-c-(.+)\)$/, '$1')
  return key.startsWith('#')
    ? key
    : getComputedStyle(document.documentElement)
        .getPropertyValue('--pr-c-' + key)
        .trim()
}

export function yearPeople(g: Group, book: Book, settings: Identity) {
  const { names, faces } = settings
  const ids = [...new Set([...book.people, ...book.games.flatMap((m) => m.slots)])]
  return (id: string): Face => {
    const number = ids.indexOf(id) + 1
    const p = face(player(g, id))
    return {
      name: names ? p.name : tr('Player {0}', number),
      colour: p.colour ?? p.avatar,
      ...(faces ? { avatar: p.avatar, photo: p.photo } : {}),
      ...(names ? {} : { number }),
    }
  }
}
const circle = (p: Pen, x: number, y: number, r: number, colour: string) => {
  if (r <= 0) return
  p.fillStyle = colour
  p.beginPath()
  p.arc(x, y, r, 0, 2 * Math.PI)
  p.fill()
}
const clip = (v: number) => Math.min(1, Math.max(0, v))
const step = (a: number, n: number, i: number) => 1 - Math.pow(1 - clip(2.1 * a - i / (n || 1)), 3)
const perLine = (k: number) => (k > 100 ? Math.ceil(Math.sqrt(k * 1.25)) : k > 40 ? 11 : k > 12 ? 8 : 5)
function bed(k: number) {
  const cols = perLine(k),
    dots: { x: number; y: number }[] = []
  for (let y = 0; dots.length < k; y++) {
    for (let x = 0; x < cols - (y % 2) && dots.length < k; x++)
      dots.push({ x: x + (y % 2 ? 0.75 : 0.25), y })
  }
  const rows = dots.at(-1)?.y ?? 0
  const w = Math.min(420 / (cols + 0.5), 290 / (rows * 0.87 + 1))
  return { dots, w, left: (420 - (cols + 0.5) * w) / 2 }
}

// The same 420 × 300 space as the poster and live painting.
export function splashOrigin(f: Fact) {
  if (f.key === 'matches' && f.total > 0) {
    const { dots, w, left } = bed(f.total)
    const last = dots.at(-1)!
    return { x: left + (last.x + 0.51) * w, y: 300 - (0.49 + 0.87 * last.y) * w }
  }
  return { x: 210, y: 150 }
}
export async function storyArt(f: Fact, who: (id: string) => Face) {
  const ids = f.key === 'long' ? (f.game?.slots ?? f.people) : f.people
  const tags = ids.map(who)
  const [portraitsByIndex, photo] = await Promise.all([
    portraits(tags),
    f.key === 'cup'
      ? load(cup)
      : f.key === 'matches' || f.key === 'rivals'
        ? load(ball)
        : f.key === 'pair' && tags.length === 2
          ? load(court)
          : null,
  ])
  const number = f.total,
    ink = inkToken('night'),
    chalk = inkToken('chalk'),
    lime = inkToken('lime'),
    swatch = inkToken(f.sky)
  const markers = f.key === 'matches' ? bed(number) : null
  const players = portraitsByIndex.length
  function draw(p: Pen, stage: number) {
    // Both the live 420×300 picture and the exported still use this geometry.
    const coin = (i: number, x: number, y: number, r: number, edge = ink) => {
      p.save()
      p.translate(x, y)
      p.scale(r / 52, r / 52)
      portraitsByIndex[i]?.(p, 0, 0, 52, edge)
      p.restore()
    }
    const row = (indexes: number[], y: number, r: number) => {
      const s = Math.min(r, 180 / Math.max(1, indexes.length))
      indexes.forEach((i, j) =>
        coin(i, 210 + (j - (indexes.length - 1) / 2) * 2 * s, y, s * step(stage, indexes.length, j)),
      )
    }
    const winners = () => {
      const rows = Math.ceil(players / 4)
      for (let i = 0; i < rows; i++)
        row(tags.map((_, j) => j).slice(i * 4, i * 4 + 4), (300 / rows) * (i + 0.5), 136 / rows)
    }
    const n = number
    switch (f.key) {
      case 'matches': {
        if (!markers || !photo) return
        const { dots, w, left } = markers
        dots.forEach(({ x, y }, j) => {
          const off = 1 - step(stage, n, j)
          if (off === 1) return
          p.drawImage(photo, left + x * w, 300 - w * (1 + 0.87 * y) - off * 420, w * 1.02, w * 1.02)
        })
        break
      }
      case 'rate':
      case 'hours': {
        const how = f.key === 'hours',
          cells = Math.ceil(n) * (how ? 1 : 0) + (how ? 0 : (f.tiles?.length ?? 0))
        const cols = how ? (cells > 30 ? 24 : 6) : cells > 30 ? 10 : cells > 8 ? 6 : 5
        const rows = Math.ceil(cells / cols),
          w = 410 / cols,
          h = Math.min(how && cells > 30 ? w * 2.6 : w, 280 / rows)
        const gap = Math.min(how ? 3 : 6, Math.min(w, h) * 0.16)
        for (let i = 0; i < cells; i++) {
          const col = i % cols,
            on = how ? (cells > 30 ? col < 7 || col > 18 : i % 2 === 0) : f.tiles?.[i] === 'W'
          const width = (w - gap) * (how && n < i + 1 ? n - i : 1),
            height = h - gap
          const x = 5 + col * w + gap / 2,
            y = 150 + (Math.floor(i / cols) - rows / 2) * h + gap / 2
          const a = step(stage, cells, i)
          if (!a) continue
          p.save()
          p.translate(x + width / 2, y + height / 2)
          p.scale(a, a)
          section(
            p,
            -width / 2,
            -height / 2,
            width,
            height,
            Math.min(width, height) / 5,
            on ? ink : how ? chalk : swatch,
          )
          if (!how) {
            if (!on) {
              p.lineWidth = Math.min(h / 8, 2)
              p.strokeStyle = ink
              p.stroke()
            }
            fit(p, tr(f.tiles![i]), 0, 0, width * 0.78, height * 0.69, on ? swatch : ink, 'center', true)
          }
          p.restore()
        }
        break
      }
      case 'wins':
        winners()
        break
      case 'streak': {
        const s = 204 / n
        for (let i = 0; i < n; i++) {
          const w = 176 + ((i % 4) - 2) * 6
          section(p, 210 - w / 2, 296 - (i + 1) * s, w, s * 0.72, s * 0.36, ink)
          const inner = Math.max(0, w - 6) * step(stage, n, i)
          if (inner > 0)
            section(p, 210 - inner / 2, 296 - (i + 1) * s + s * 0.12, inner, s * 0.48, s * 0.24, lime)
        }
        row(
          tags.map((_, i) => i),
          45,
          40,
        )
        break
      }
      case 'pair': {
        if (!photo) {
          row(
            tags.map((_, i) => i),
            148,
            94,
          )
          break
        }
        const frame = courtLayout('side', 'partners', 'teams', false, 460, 2, 2.5, 'blue')
        p.save()
        p.translate(-20, (300 - frame.height) * 0.66)
        p.drawImage(photo, 0, 0, 460, frame.height)
        f.ticks?.forEach((k, i) => stamp(p, frame.surface, i, k, chalk))
        frame.targets.forEach((spot, i) => {
          if (!tags[i]) return
          const a = step(stage, players, i)
          const r = (spot.size / 2) * (0.7 + a * 0.3)
          const y = spot.y - (1 - a) * 128
          coin(i, spot.x, y, r, ink)
          section(p, spot.x - r * 1.1, y + r * 0.88, r * 2.2, 19, 5, ink)
          fit(
            p,
            tags[i].name,
            spot.x,
            y + r * 0.88 + 9.5,
            r * 1.88,
            13,
            avatarTint(tags[i].colour),
            'center',
          )
        })
        p.restore()
        break
      }
      case 'back': {
        const lines = Math.max(1, n)
        p.lineCap = 'round'
        for (let i = 0; i < lines; i++) {
          const tint = avatarTint(who(f.tiles?.[i] ?? ids[0]).colour)
          const h = lines === 1 ? 0 : (148 * i) / (lines - 1),
            a = step(stage, lines, i)
          p.beginPath()
          p.moveTo(10, 102 + h * 0.44)
          p.bezierCurveTo(122, 104 + h * 0.44, 119, 238 + h * 0.36, 181, 238 + h * 0.36)
          p.bezierCurveTo(258, 239 + h * 0.36, 237, 15 + h, 408, 15 + h)
          p.lineWidth = Math.min(14, Math.max(1, 159 / lines))
          p.strokeStyle = tint
          p.setLineDash([Math.max(0.1, a * 680), 700])
          p.stroke()
          p.setLineDash([])
          circle(p, 408, h + 15, a === 1 ? Math.max(3, p.lineWidth * 0.74) : 0, tint)
        }
        break
      }
      case 'rivals': {
        if (!photo) return
        section(p, 16, 235, 388, 37, 10, ink)
        section(p, 23, 242, 374, 20, 5, inkToken('violet'))
        const [a, b] = f.ticks!
        const cols = Math.max(4, Math.ceil(Math.sqrt(Math.max(a, b) * 1.4)))
        const size = Math.min(38, 174 / cols, 122 / Math.max(1, Math.ceil(Math.max(a, b) / cols)))
        for (let j = 0; j < 2; j++) {
          const k = j ? b : a,
            mid = 113 + 194 * j
          for (let i = 0; i < k; i++) {
            const x = mid + ((i % cols) - cols / 2) * size,
              y = 244 - (1 + Math.floor(i / cols)) * 0.9 * size
            p.drawImage(photo, x, y - (1 - step(stage, k, i)) * 400, size, size)
          }
          const centre = 228 - Math.ceil(k / cols) * 0.9 * size - 30
          coin(j, mid, centre, 28)
          section(p, mid - 45, centre - 59, 90, 26, 8, ink)
          fit(p, tags[j].name, mid, centre - 46, 82, 17, avatarTint(tags[j].colour), 'center')
        }
        break
      }
      case 'long': {
        const m = f.game
        if (!m?.score) break
        const cells = m.score.sets.length
        const cols = Math.min(4, cells),
          lines = Math.ceil(cells / cols)
        const height = Math.min(115, 260 / (2 * lines)),
          w = Math.min(96, 282 / cols)
        for (let j = 0; j < 2; j++) {
          const yy = 150 + (j - 0.5) * height * lines
          coin(2 * j, 42, yy, Math.min(30, height * 0.4), chalk)
          coin(2 * j + 1, 95, yy, Math.min(30, height * 0.4), chalk)
          m.score.sets.forEach((s, i) => {
            const x = 272 + w * ((i % cols) - cols / 2),
              y = yy + height * (Math.floor(i / cols) - lines / 2)
            const good = s[j] > s[1 - j]
            p.save()
            p.translate(x + w / 2, y + height / 2)
            const a = step(stage, cells, i)
            p.scale(a, a)
            section(p, 3 - w / 2, 3 - height / 2, w - 6, height - 6, 11, good ? lime : ink)
            fit(p, String(s[j]), 0, 0, w - 16, height * 0.74, good ? ink : chalk, 'center', true)
            p.restore()
          })
        }
        break
      }
      case 'guess': {
        if (tags.length > 1) {
          winners()
          break
        }
        const [calls, right, exact] = f.ticks!
        const circles = [
          [exact, 0, 72],
          [right - exact, 80, 111],
          [calls - right, 120, 145],
        ]
        circle(p, 210, 150, 76, ink)
        for (const r of [114, 147]) {
          p.beginPath()
          p.arc(210, 150, r, 0, 2 * Math.PI)
          p.strokeStyle = ink
          p.globalAlpha = 0.27
          p.stroke()
          p.globalAlpha = 1
        }
        circles.forEach(([total, from, to], j) => {
          for (let i = 0; i < total; i++) {
            const a = step(stage, total, i)
            if (!a) continue
            const deg = j ? ((i + 0.45) * Math.PI * 2) / total : i * 2.4
            const d =
              (j ? from + (to - from) * (0.4 + 0.2 * (i % 2)) : Math.sqrt(i / Math.max(1, total)) * to) +
              (1 - a) * 290
            const r = Math.min(7, 38 / Math.sqrt(total))
            const x = 210 + d * Math.cos(deg),
              y = 150 + d * Math.sin(deg)
            circle(p, x, y, r, j ? ink : lime)
            if (j === 2) circle(p, x, y, r * 0.5, lime)
          }
        })
        break
      }
      case 'cup':
        if (photo) p.drawImage(photo, 65, 0, 290, 259)
        if (n === 1 || tags.length === 1)
          row(
            tags.map((_, i) => i),
            258,
            39,
          )
        break
      case 'badges': {
        // Static export. The app uses the full family plates and glyphs.
        const goals = f.medals ?? [],
          cols = goals.length > 20 ? 8 : goals.length > 6 ? 5 : 3
        const dy = Math.min(116, 295 / Math.max(1, Math.ceil(goals.length / cols))),
          dx = Math.min(410 / cols, dy * 1.3)
        goals.forEach((b, i) => {
          const x = 210 + dx * ((i % cols) - 0.5 * (cols - 1)),
            y = dy * (0.5 + Math.floor(i / cols))
          circle(p, x, y, dy * 0.46, ink)
          circle(p, x, y, dy * 0.403, inkToken('medal-blue'))
          fit(p, String(b.target), x, y, dx * 0.58, dy * 0.5, ink, 'center', true)
        })
      }
    }
  }
  return draw
}
