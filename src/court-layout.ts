import plates from '../design/assets/court/anchors.json'
export type Moment = 'find' | 'replies' | 'five' | 'teams' | 'court' | 'draw' | 'agree' | 'loss' | 'work'
export type Camera = 'side' | 'corner' | 'tall' | 'low' | 'plan'
export type Turf = 'blue' | 'violet' | 'green' | 'clay' | 'brick' | 'mint' | 'pink'
export type Layout =
  | 'partners'
  | 'net'
  | 'baseline'
  | 'squad'
  | 'photo'
  | 'empty'
  | 'centre'
  | 'gate'
  | 'outside'
  | 'wall'
type Point = [number, number]
export type Target = { x: number; y: number; size: number; below: boolean }
export type Rect = { left: number; top: number; w: number; h: number }
type Label = Rect & { size: number }
const floodlight: Record<Moment, Turf> = {
  find: 'clay',
  replies: 'violet',
  five: 'pink',
  teams: 'green',
  court: 'blue',
  draw: 'violet',
  agree: 'green',
  loss: 'clay',
  work: 'green',
}
const near: Point[] = [
  [-2.4, 6],
  [2.4, 6],
  [-2.4, -5.4],
  [2.4, -5.4],
]
const side: Point[] = [
  [-3, 7.4],
  [2.9, 4.2],
  [-3, -7],
  [2.9, -4.2],
]
const back: Point[] = [
  [-3, 8.6],
  [3.2, 8.4],
  [-3, -8.6],
  [3.2, -8.4],
]
// Approved camera marks in metres from the service line. Smaller rosters
// leave places empty in pairs so that the group stays centred on the net.
const photoMarks: Record<'tall' | 'corner', Point[][]> = {
  tall: [
    [
      [-3.3, -5.6],
      [0, -7.6],
      [3.3, -5.6],
      [-1.75, -0.7],
      [1.75, -0.7],
      [-3.1, 4.7],
      [0, 6.1],
      [3.1, 4.7],
    ],
    [
      [-3.4, -6],
      [-0.1, -7],
      [3.4, -6],
      [-3.4, -1.5],
      [0, -2.4],
      [3.4, -1.5],
      [-3.3, 2.8],
      [3.3, 2.8],
      [-1.6, 6.4],
      [1.7, 6.4],
    ],
  ],
  corner: [
    [
      [-2.9, 7.6],
      [-2.9, 3],
      [-2.9, -2.2],
      [-2.9, -7],
      [2.5, 5.9],
      [2.5, 1.5],
      [2.5, -3],
      [2.5, -7.3],
    ],
    [
      [-3, 8.4],
      [-3, 4.6],
      [-3, 0.6],
      [-3, -3.4],
      [-3, -7.6],
      [2.5, 7.2],
      [2.5, 3.5],
      [2.5, -0.2],
      [2.5, -3.9],
      [2.5, -7.6],
    ],
  ],
}
const tightRows = [
  [[], [6], [3, 4], [1, 3, 4], [0, 2, 5, 7], [0, 2, 3, 4, 6], [0, 2, 3, 4, 5, 7], [0, 1, 2, 3, 4, 5, 7]],
  [[], [5], [1, 6], [1, 2, 5], [1, 2, 5, 6], [0, 1, 2, 5, 6], [0, 1, 2, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6]],
]
function spots(camera: Camera, layout: Layout, count: number): Point[] {
  const tall = camera === 'tall'
  if (layout === 'photo') {
    const row = photoMarks[tall ? 'tall' : 'corner'][Number(count > 8)]
    return tightRows[tall ? 0 : 1][count]?.map((i) => row[i]) ?? row.slice(0, count)
  }
  if (layout === 'outside') return [[7.3, 0.2]]
  if (layout === 'centre') return [[0.2, 1]]
  if (layout === 'gate' || layout === 'wall') {
    const back: Point[] = [
      [-3.9, 9],
      [4, 9.3],
      [-3.9, -9],
      [4, -9.3],
    ]
    return layout === 'gate' ? [...back, [6.3, 0]] : back
  }
  if (layout === 'empty') return []
  if (layout === 'net' || layout === 'squad') {
    const cols = Math.min(5, count)
    const gap = cols > 4 ? 2.55 : 2.93
    return Array.from({ length: Math.min(10, count) }, (_, i) => {
      const row = Math.floor(i / cols),
        n = Math.min(cols, count - row * cols)
      const along = ((i % cols) - (n - 1) / 2) * gap,
        depth = count > 5 ? (row === 0 ? -5 : 5) : 0
      return tall ? [along, depth] : [depth, along * (count > 5 ? 1.22 : 1.38)]
    })
  }
  if (layout === 'baseline') return tall ? near.map(([x, y]) => [x * 1.4, y * 1.3]) : back
  return tall ? near : side
}
const project = (m: number[], x: number, z: number): Point => {
  const depth = m[6] * x + m[7] * z + m[8]
  return [(m[0] * x + m[1] * z + m[2]) / depth, (m[3] * x + m[4] * z + m[5]) / depth]
}
// All dimensions are CSS pixels except court positions in metres.
// The art can scale in either direction, but never crop or stretch.
export function courtLayout(
  camera: Camera,
  layout: Layout,
  moment: Moment,
  night: boolean,
  width: number,
  count: number,
  scale = 1.7,
  day: Turf = 'blue',
  squad?: Turf,
) {
  const key: keyof typeof plates = `${camera}-${squad ?? (night ? floodlight[moment] : day)}-${night ? 'night' : 'day'}`
  const { w, h, feet, head } = plates[key]
  const height = (width * h) / w
  const targets = spots(camera, layout, count).map(([x, z], i) => {
    const [u, v] = project(feet, x, z)
    const above = project(head, x, z)[1]
    const upright = camera === 'tall'
    const across = project(feet, x + Number(upright), z + Number(!upright))[0]
    const metre = Math.max(Math.abs(across - u) * width, ((v - above) * height) / 2.6)
    const line = layout === 'net' || layout === 'squad'
    const below = line ? (i % 5) % 2 === 1 : !upright && x > 0
    return {
      x: u * width,
      y: v * height,
      size: Math.max(layout === 'photo' ? 40 : 20, scale * metre),
      below,
    }
  })
  if (layout === 'net' || layout === 'squad') {
    const smallest = Math.min(...targets.map((t) => t.size))
    for (const t of targets) t.size = smallest
  }
  // Project a 200 x 400 CSS-pixel score layer along the same 10 x 20 m
  // playing surface. Perspective is applied by the compositor, never to faces.
  const [a, b, c, d, e, f, p, q, r] = feet
  const surface = [
    (a * width) / 20,
    (d * height) / 20,
    0,
    p / 20,
    (b * width) / 20,
    (e * height) / 20,
    0,
    q / 20,
    0,
    0,
    1,
    0,
    (c - 5 * a - 10 * b) * width,
    (f - 5 * d - 10 * e) * height,
    0,
    r - 5 * p - 10 * q,
  ]
  return { key, w, h, height, targets, surface }
}
export const touches = (a: Rect, b: Rect, pad = 2) =>
  a.left < b.left + b.w + pad &&
  b.left < a.left + a.w + pad &&
  a.top < b.top + b.h + pad &&
  b.top < a.top + a.h + pad
export const coinBox = (t: Target): Rect => ({
  left: t.x - t.size / 2,
  top: t.y - t.size,
  w: t.size,
  h: t.size,
})
// Check every face, even the ones still dropping in. A fallback key below
// the picture retains all names if large type leaves too little room.
export function courtLabels(
  width: number,
  height: number,
  targets: Target[],
  labels: string[],
  measure: (s: string, size: number) => number,
  textScale = 1,
  extras?: number[],
  reserved?: Rect,
) {
  const occupied: Rect[] = targets.map(coinBox)
  if (reserved) occupied.push(reserved)
  const placed: (Label | undefined)[] = []
  for (const [index, anchor] of targets.entries()) {
    const label = labels[index]
    let match: Label | undefined
    if (label) {
      for (const [base, flip, offset] of [
        [14, 0, 0],
        [12, 0, 0],
        [12, 1, 0],
        ...[8, 16, 24, 32, 40].flatMap((dx) => [
          [12, 0, dx],
          [12, 0, -dx],
          [12, 1, dx],
          [12, 1, -dx],
        ]),
      ]) {
        const size = base * textScale
        const w = Math.ceil(measure(label, size)) + (extras?.[index] ?? 0) + 18,
          h = Math.ceil(size * 1.22) + 7
        const left = Math.max(1, Math.min(width - w - 1, anchor.x + offset - w / 2))
        const top = anchor.below !== !!flip ? anchor.y + 4 : anchor.y - anchor.size - h - 4
        const box = { left, top, w, h, size }
        if (top < 0 || top + h > height || w > width || occupied.some((other) => touches(box, other)))
          continue
        match = box
        occupied.push(box)
        break
      }
    }
    placed.push(match)
  }
  return placed
}
