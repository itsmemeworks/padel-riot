// Fits the court into the space beside the words, whatever the window's shape.
// The scenes choose the angle. This chooses the distance and the place.
import type { View } from './world/types'

/** The camera's vertical field of view, in degrees. */
export const FOV = 24
/** Part of the window, from 0 to 1 each way. */
export type Room = { left: number; right: number; top: number; bottom: number }

/** The slab the court sits on and the top of its cage, in metres. */
const CORNERS = [-6.2, 6.2].flatMap((x) =>
  [-11.2, 11.2].flatMap((z) => [-0.7, 4].map((y) => [x, y, z] as const)),
)
/** Where the courts land in the window before anything moves them off centre. */
export function outline(view: View, aspect: number, courts: readonly (readonly number[])[]): Room {
  const { az, el, w, x = 0, y = 0.6, z = 0 } = view
  const half = Math.tan((FOV * Math.PI) / 360)
  const away = w / (2 * half * aspect)
  const [sa, ca, se, ce] = [Math.sin(az), Math.cos(az), Math.sin(el), Math.cos(el)]
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }
  for (const [cx, cy, cz] of courts)
    for (const [px, py, pz] of CORNERS) {
      const dx = cx + px - x
      const dy = cy + py - y
      const dz = cz + pz - z
      const out = dx * sa + dz * ca
      const depth = 2 * half * (away - out * ce - dy * se)
      const across = 0.5 + (dx * ca - dz * sa) / (depth * aspect)
      const down = 0.5 - (dy * ce - out * se) / depth
      box.left = Math.min(box.left, across)
      box.right = Math.max(box.right, across)
      box.top = Math.min(box.top, down)
      box.bottom = Math.max(box.bottom, down)
    }
  return box
}

/** As big as it goes without leaving the room. `sy` is a wish, not a promise. */
export function frameCourts(
  view: View,
  aspect: number,
  room: Room,
  courts: readonly (readonly number[])[] = [[0, 0, 0]],
): View {
  let { w } = view
  let box = outline(view, aspect, courts)
  // Up close the near end grows faster, so it takes a few goes.
  for (let i = 0; i < 6; i++) {
    w *= Math.max(
      (box.right - box.left) / (room.right - room.left),
      (box.bottom - box.top) / (room.bottom - room.top),
    )
    box = outline({ ...view, w }, aspect, courts)
  }
  const middle = (a: number, b: number) => (a + b) / 2
  return {
    ...view,
    w,
    sx: middle(room.left, room.right) - middle(box.left, box.right),
    sy: Math.min(room.bottom - box.bottom, Math.max(room.top - box.top, view.sy ?? 0)),
  }
}
