// Packs public/favicon.svg into favicon.ico, for search engines and older
// browsers that don't take a drawing.
//   node --import tsx scripts/riot-favicon.ts
import { readFileSync, writeFileSync } from 'node:fs'
// Wrangler brings this one along.
import sharp from 'sharp'

const full = readFileSync('public/favicon.svg', 'utf8')
// Seven holes turn to mush at 16 pixels, so the smallest one has four big ones.
const holes = [
  [80, 52],
  [124, 52],
  [80, 100],
  [124, 100],
].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14"/>`)
const small = full
  .replace(/(<circle [^>]+>)+/, holes.join(''))
  .replace(/<path d="M36 164[^>]+>/, '<path d="M36 160L82 148V160L36 172Z"/>')

const pictures = await Promise.all(
  [16, 32, 48].map(async (size) => ({
    size,
    png: await sharp(Buffer.from(size === 16 ? small : full), { density: 300 })
      .resize(size, size)
      .png()
      .toBuffer(),
  })),
)
const head = Buffer.alloc(6 + pictures.length * 16)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(pictures.length, 4)
let offset = head.length
pictures.forEach(({ size, png }, i) => {
  const at = 6 + i * 16
  head.writeUInt8(size, at)
  head.writeUInt8(size, at + 1)
  head.writeUInt16LE(1, at + 4)
  head.writeUInt16LE(32, at + 6)
  head.writeUInt32LE(png.length, at + 8)
  head.writeUInt32LE(offset, at + 12)
  offset += png.length
})
writeFileSync('public/favicon.ico', Buffer.concat([head, ...pictures.map(({ png }) => png)]))
