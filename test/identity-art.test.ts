import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

test('home screens have separate opaque icons for ordinary and adaptive masks', () => {
  const manifest = JSON.parse(readFileSync('public/riot.webmanifest', 'utf8'))
  const adaptive = manifest.icons.find((entry: { purpose?: string }) => entry.purpose === 'maskable')
  assert.deepEqual(adaptive, {
    src: '/icon-maskable-512.png',
    sizes: '512x512',
    type: 'image/png',
    purpose: 'maskable',
  })
  for (const [file, pixels] of [
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['icon-maskable-512.png', 512],
    ['touch.png', 180],
  ] as const) {
    const bytes = readFileSync('public/' + file)
    assert.equal(bytes.readUInt32BE(16), pixels)
    assert.equal(bytes.readUInt32BE(20), pixels)
    assert.equal(bytes[25], 2, file + ' must have an opaque RGB canvas')
  }
})
test('alerts use a transparent monochrome badge, separate from the app icon', () => {
  const alerts = readFileSync('src/alerts.js', 'utf8')
  assert.match(alerts, /badge: '\/badge-96\.png'/)
  const badge = readFileSync('public/badge-96.png')
  assert.equal(badge.readUInt32BE(16), 96)
  assert.equal(badge.readUInt32BE(20), 96)
  assert.equal(badge[25], 6)
})
