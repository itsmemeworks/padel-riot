import type { RecordOfDraw } from '../shared/model'
import { courtLayout } from './court-layout'

// Only projection and staging. Never draw, shuffle or seed the server's saved result here.
export const countIn = 2310
export const swaps: number[] = []
for (let t = 4900, i = 0; t < 6280; t += 150 + 7.2 * i * i, i++) swaps.push(Math.round(t))
const seats = [3300, 4140, 4960]
export const beatAt = (t: number) => Math.max(0, 3 - Math.floor(t / 770))
export const restAt = (t: number, places: number) =>
  t >= 7650 ? places : (places === 8 ? [0, 3, 5, 7] : [0, 1, 2, 3])[seats.filter((x) => t >= x).length]
export const teamAt = (t: number) =>
  t < 3480 ? 'row' : t < 4730 ? 'near' : t < 4900 ? 'far' : t < 6280 ? 'swap' : t < 7050 ? 'hold' : 'end'
const lights: number[] = []
for (let t = countIn; t < 5460; t += 113) lights.push(t)
for (let t = 5460; t < 6835; t += t < 6560 ? 151 : 280) lights.push(t)

export function cues(teams: boolean) {
  const beats: { at: number; kind: 'count' | 'land' | 'tick' | 'rise' | 'payoff'; pitch: number }[] = []
  const add = (kind: (typeof beats)[number]['kind'], times: number[]) =>
    times.forEach((at, i) => beats.push({ at, kind, pitch: i % 8 }))
  add('count', [0, 770, 1540])
  add('land', teams ? [3480, 4730] : seats)
  add('tick', teams ? swaps : lights)
  add('rise', [teams ? 6280 : 6835])
  add('payoff', [teams ? 7050 : 7650])
  return beats.sort((a, b) => a.at - b.at)
}
export function cast(r: RecordOfDraw, viewer: string, secondary = false) {
  const teams = ['shuffle', 'mix', 'manual', 'closer'].includes(r.kind)
  const own = r.four.indexOf(viewer),
    peer = r.companion
  const ready =
    teams && own >= 0
      ? [r.four[own], r.four[own ^ 1], ...r.four.slice(own < 2 ? 2 : 0, own < 2 ? 4 : 2)]
      : peer
        ? secondary
          ? [...peer.four, ...r.four]
          : [...r.four, ...peer.four]
        : [...r.four]
  const out = r.queue.filter((id) => !ready.includes(id))
  const all = teams
    ? ready
    : [
        ...new Set([
          ...r.eligible.filter((id) => ready.includes(id) || out.includes(id)),
          ...ready,
          ...out,
        ]),
      ]
  return {
    teams,
    all,
    ready,
    out,
    bench: !ready.includes(viewer),
    end: teams ? 7050 : 7650,
    game: peer?.four.includes(viewer) ? peer.id : r.game,
  }
}
export type Roles = ReturnType<typeof cast>
type Point = { x: number; y: number; size: number }
export type Face = Point & {
  id: string
  light?: boolean
  captionWidth?: number
  quiet?: boolean
  safe?: boolean
  tag?: 'up' | 'down'
  opacity?: number
}
type Floor = {
  x: number
  y: number
  w: number
  camera: 'tall' | 'corner'
  style: 'clay' | 'blue' | 'violet'
}
export type View = { people: Face[]; gaps: Point[]; floors: Floor[]; bench?: Point; left?: number }
const clamp = (t: number, min: number, max: number) => Math.min(max, Math.max(min, t))
const along = (a: number, b: number, q: number) => a + (b - a) * q
const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 4
function fly(a: Point, b: Point, t: number, rise = 0): Point {
  if (t >= 1) return b
  const q = ease(t)
  return {
    x: along(a.x, b.x, q),
    y: along(a.y, b.y, q) - Math.sin(Math.PI * clamp(t, 0, 1)) * rise,
    size: along(a.size, b.size, q),
  }
}
// The stage can grow inside the scrolling dialog. Reserve an entire row for
// every group of labelled portraits, even when the phone is short or zoomed.
function lineUp(ready: number, out: number, w: number) {
  const wide = w >= 850,
    two = ready > 4
  const room = w * (wide ? (two ? 0.32 : 0.4) : 0.96)
  const benchRows = Math.ceil(out / Math.max(1, Math.floor(room / 64)))
  // Balance the rows before sizing a seat. Twelve reserves fit as four per
  // row on a phone instead of two crowded rows and a short third row.
  const columns = benchRows ? Math.ceil(out / benchRows) : 1
  const separation = !wide && benchRows > 1 ? 24 : 0
  const courtRows = two ? 2 : 1
  const rows = wide ? Math.max(courtRows, benchRows) : courtRows + benchRows
  return { room, columns, benchRows, courtRows, rows, separation }
}

export const settledAt = ({ end, teams }: Roles) => end + (teams ? 480 : 520)

export function drawHeight({ teams, ready, out }: Roles, w: number) {
  if (teams) return 0
  const { rows, separation } = lineUp(ready.length, out.length, w)
  return rows * 104 + separation + 6
}

export function position(show: Roles, w: number, h: number, t: number): View {
  const wide = w >= 850,
    land = wide && show.teams
  const frame = show.teams ? pairs(show, w, h, t, land) : sitOut(show, w, h, t, wide)
  for (const p of frame.people) {
    p.size = Math.min(w, h, p.size)
    p.x = clamp(p.x, (p.size - w) / 2, (w - p.size) / 2)
    p.y = clamp(p.y, (p.size - h) / 2, (h - p.size) / 2)
  }
  return frame
}
function pairs({ ready, end }: Roles, w: number, h: number, t: number, wide: boolean): View {
  const finished = t >= end,
    camera = wide ? 'corner' : 'tall'
  const cw =
    (wide ? Math.min(h * 1.56, w * 0.9) : Math.min((h * 0.99 * 900) / 1282, w)) *
    (0.94 + 0.06 * ease((t - end) / 480))
  const { height, targets } = courtLayout(
    camera,
    'partners',
    'court',
    false,
    cw,
    4,
    wide ? 3.2 : 3,
    'clay',
  )
  const goal = targets.map(({ x, y, size }) => {
    const across = x - cw / 2
    const top = y - height / 2 - size * 0.34
    const radius = Math.max(22, size / 2)
    return {
      x: wide ? across : Math.sign(across) * Math.max(29, Math.abs(across)),
      y: wide ? top : Math.sign(top) * clamp(Math.abs(top), radius + 28, h / 2 - radius - 28),
      size: radius * 2,
    }
  })
  if (wide) {
    // In the corner view the far pair project onto the same column.
    // Keep each name and the optional alias clear of the other player.
    const [, , back, front] = goal
    const clearance = (back.size + front.size) / 2 + 56
    const spread = Math.max(0, clearance - (front.y - back.y))
    back.y = Math.max(-h / 2 + back.size / 2 + 28, back.y - spread / 2)
    front.y = Math.max(front.y, back.y + clearance)
  }
  const gap = Math.min(132, w * 0.205, h * 0.33)
  const row = goal.map((_, i) => ({
    x: (i - 1.5) * gap,
    y: wide ? h * 0.36 : -gap * 0.3,
    size: gap * 0.82,
  }))
  const spots = goal.map((g, i) => ({
    ...g,
    x: i === 1 ? (wide ? -0.055 : -0.02) * cw : cw * (wide ? 0.075 : 0.255),
    y: wide ? -h * 0.11 : -h * 0.026,
    size: Math.min(gap * 1.09, g.size * 1.33),
  }))
  const land = (i: number) => (i === 0 ? 3480 : i === 2 ? 4730 : end)
  const swings = swaps.filter((at) => at <= t).length
  function side(i: number, k: number) {
    return goal[k % 2 ? i : 4 - i]
  }
  function seat(i: number) {
    if (i === 0 || i === 2) return fly(row[i], goal[i], (t - land(i)) / 480, Math.min(120, h * 0.28))
    if (t >= end) return fly(spots[i], goal[i], (t - end) / 480, Math.min(130, h * 0.25))
    if (t >= 6280) return fly(side(i, swings), spots[i], (t - 6280) / 350)
    if (!swings) return row[i]
    const at = swaps[swings - 1]
    return fly(
      swings === 1 ? row[i] : side(i, swings - 1),
      side(i, swings),
      (t - at) / Math.min(270, (swaps[swings] ?? 6280) - at),
      Math.min(48, h * 0.085),
    )
  }
  return {
    floors: [{ x: 0, y: 0, w: cw, camera, style: 'clay' }],
    gaps: t < countIn || finished ? [] : goal.filter((_, i) => t < land(i)),
    people: ready.map((id, i) => ({
      ...seat(i),
      id,
      tag: 'up',
      light: t >= 6280 && !finished && i % 2 === 1,
    })),
  }
}
function sitOut({ all, ready, out, end }: Roles, w: number, h: number, t: number, wide: boolean): View {
  const n = all.length,
    two = ready.length > 4,
    lanes = two ? 2 : 1,
    tablet = w >= 620 && !wide
  const last = t >= 5460 && t < end,
    done = t >= end,
    safe = restAt(t, ready.length)
  const undecided = all.filter((id) => !ready.slice(0, safe).includes(id))
  const cap = wide ? 118 : tablet ? 128 : 84
  const max = Math.min(cap, h * 0.243, (wide ? 1180 : w * 2.7) / (n + 1.4))
  const face = Math.min(max, n > 9 ? (h * 2.1) / n : max)
  const rx = wide ? Math.min(w * 0.4, h * 0.98) : w / 2 - face / 2 - (tablet ? 70 : 5),
    ry = h / 2 - face / 2 - 21
  const ring = all.map((_, i) => ({
    x: rx * Math.sin((i * Math.PI * 2) / n),
    y: -8 - ry * Math.cos((i * Math.PI * 2) / n),
    size: face,
  }))
  const cw = (k: number, ratio: number) => Math.min((h * k * 900) / 1282, w * ratio)
  const small = cw(wide ? (two ? 0.46 : 0.56) : two ? 0.34 : 0.46, wide ? 0.4 : two ? 0.38 : 0.44)
  const mid = cw(wide ? 0.94 : two ? 0.46 : 0.56, wide ? 0.4 : two ? 0.46 : 0.62)
  const { room, columns, benchRows, courtRows, rows, separation } = lineUp(ready.length, out.length, w)
  const final = Math.max(
    two ? 124 : 0,
    cw(
      wide ? (two ? 0.9 : 0.97) : two ? 0.54 : benchRows > 1 ? 0.44 : 0.84,
      wide ? (two ? 0.27 : 0.4) : two ? 0.49 : 0.9,
    ),
  )
  const a = ease((t - 5460) / 360),
    b = ease((t - end) / 520)
  const size = along(along(small, mid, a), final, b)
  const margin = wide ? 0 : Math.min(44, h * 0.09, Math.max(0, h - separation - rows * 104))
  const pitch = clamp((h - margin - separation) / rows, 104, 174)
  const courtHeight = wide ? h : Math.max(104 * courtRows, h - margin - separation - benchRows * pitch)
  const center = (courtHeight - h) / 2
  const courtX = wide && out.length ? -w * (two ? 0.18 : 0.22) : 0
  const benchX = wide ? w * (two ? 0.33 : 0.285) : 0
  const x = along(wide ? -w * (two ? 0.1 : 0.13) * a : 0, courtX, b)
  const y = along(wide ? 0 : along(-6, -h * 0.21, a), Math.max(center, ((size * 1282) / 900 - h) / 2), b)
  const floors = Array.from(
    { length: lanes },
    (_, i): Floor => ({
      x: x + (i - (lanes - 1) / 2) * size * 1.02,
      y,
      w: size,
      camera: 'tall',
      style: i ? 'violet' : 'blue',
    }),
  )
  const net = courtLayout('tall', 'net', 'court', true, size, 4, 2.75)
  const step = two ? final / 2 : Math.min(132, w * (wide ? 0.13 : 0.225))
  const places = ready.map((_, i) => {
    const ground = floors[Math.floor(i / 4)],
      p = net.targets[i % 4]
    const gap = Math.min(96, w * 0.16)
    const to = {
      x: ground.x + p.x - size / 2,
      y: ground.y + p.y - net.height / 2 - p.size * 0.32,
      size: Math.min(size * 0.236, p.size),
    }
    const start = two
      ? to
      : fly(
          to,
          { x: ground.x + (i - 1.5) * gap, y: ground.y - gap * 0.34, size: gap * 0.82 },
          (t - 5460) / 360,
        )
    if (!done) return start
    const depth = Math.min(courtHeight / courtRows, step + 56)
    return fly(
      start,
      {
        x: ground.x + (two ? (i % 2) - 0.5 : i - 1.5) * step,
        y: center + (two ? (i % 4 < 2 ? 0.5 : -0.5) * depth : 0),
        size: Math.min(step * 0.8, depth - 56),
      },
      (t - end) / 520,
    )
  })
  const arrivals = two ? [3300, 3300, 3300, 4140, 4140, 4960, 4960, end] : [...seats, end]
  const waiting = all.filter((id) => !ready.slice(0, -1).includes(id))
  const waitingSpot = (index: number) => {
    const room = wide ? w * 0.425 : w * 0.96
    const cols = Math.min(waiting.length, Math.max(2, Math.ceil(room / 112)))
    const rows = Math.ceil(waiting.length / cols)
    const span = Math.min(cols, waiting.length - Math.floor(index / cols) * cols)
    const gap = Math.min(room / cols, (wide ? h * 0.86 : h * 0.46) / rows, h * 0.42)
    return {
      x: (wide ? w * 0.24 : 0) + ((index % cols) - (span - 1) / 2) * gap,
      y: (wide ? 0 : h * 0.265) + (Math.floor(index / cols) - (rows - 1) / 2) * gap,
      size: Math.min(gap * 0.8, h * 0.36),
    }
  }
  const gap = Math.min(room / columns, 148)
  const reserve = (index: number) => {
    const row = Math.floor(index / columns)
    const span = Math.min(columns, out.length - row * columns)
    const top = wide ? (-benchRows * pitch) / 2 : h / 2 - margin - benchRows * pitch
    return {
      x: benchX + ((index % columns) - (span - 1) / 2) * gap,
      y: top + (row + 0.5) * pitch,
      size: Math.min(gap * 0.8, pitch - 56),
    }
  }
  const next = seats.find((z) => z > t)
  const which = last ? lights.filter((z) => z >= 5460 && z <= t).length - 1 : Math.floor(t / 113)
  const hot =
    t < countIn || done
      ? undefined
      : next && next - t < 260
        ? ready[safe]
        : undecided[which % undecided.length]
  const people = all.map((id, i): Face => {
    const j = ready.indexOf(id),
      q = waiting.indexOf(id),
      start = ring[i]
    const pair = q < 0 ? start : waitingSpot(q)
    if (j >= 0 && j < safe)
      return {
        id,
        ...fly(
          j === ready.length - 1 ? pair : start,
          places[j],
          (t - arrivals[j]) / 520,
          Math.min(90, h * 0.2),
        ),
        safe: !done,
        captionWidth: step - 4,
        tag: done ? 'up' : undefined,
      }
    if (done)
      return {
        id,
        ...fly(pair, reserve(out.indexOf(id)), (t - end) / 520, Math.min(30, h * 0.08)),
        captionWidth: gap - 4,
        tag: out.length > 1 ? 'up' : undefined,
      }
    const drop = ease((t - 80 - (i * 1300) / n) / 350)
    const spot = last ? fly(start, pair, (t - 5460) / 360) : { ...start, y: start.y - (1 - drop) * 38 }
    return { id, ...spot, opacity: drop, tag: 'down', light: id === hot, quiet: last && id !== hot }
  })
  const bench = done && out.length ? reserve(out.length - 1) : undefined
  return {
    people,
    floors,
    gaps: t < countIn ? [] : places.slice(safe),
    left: t >= countIn && !two && !done && !last ? ready.length - safe : undefined,
    bench: bench && {
      x: benchX,
      y: bench.y + bench.size * 0.53,
      size: Math.min(
        room,
        bench.size * 1.48 * columns,
        Math.max(60, (h / 2 - bench.y - bench.size * 0.53) * 3),
      ),
    },
  }
}
