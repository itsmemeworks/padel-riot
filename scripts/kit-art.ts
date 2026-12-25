import { readFileSync } from 'node:fs'

// Vite imports only shipped plates. A user photo, a report capture or an
// arbitrary extra image in dist must never enter a kit or a worker cache.
export function shippedArt(file: string, bytes: Uint8Array | string) {
  const match = /^([\w-]+)-[\w-]{8}\.(webp|png)$/.exec(file)
  if (!match || typeof bytes === 'string') return false
  const name = match[1] + '.' + match[2]
  const court =
    /^(side|tall|corner|plan|low)-(blue|brick|clay|green|mint|pink|violet)-(day|night)\.webp$/.test(name)
  if (!court && !['grain.png', 'cup.webp', 'ball.webp', 'spoon.webp', 'badge.webp'].includes(name))
    return false
  return readFileSync('design/assets/' + (court ? 'court/' : '') + name).equals(bytes)
}
