// The server and installed web bundle can be from different releases.
export const version = '0.2.0-beta.4'
export const protocol = 1
export type Release = { version: string; api: number }
export type Update = { installed: Release; latest?: Release; newer: boolean }

const parse = (value: string) => {
  const found =
    /^v?(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})(?:-beta\.(0|[1-9]\d{0,4}))?$/.exec(value)
  if (found)
    return [Number(found[1]), Number(found[2]), Number(found[3]), found[4] ? Number(found[4]) : Infinity]
}
export function newer(candidate: string, current: string) {
  const next = parse(candidate),
    base = parse(current)
  if (!next || !base) return false
  for (const [i, v] of next.entries()) if (v !== base[i]) return v > base[i]
  return false
}
