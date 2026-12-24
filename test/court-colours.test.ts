import assert from 'node:assert/strict'
import test from 'node:test'
import { paint, court } from '../src/design.js'

function light(hex: string) {
  const [r, g, b] = [1, 3, 5].map((index) => {
    const v = parseInt(hex.slice(index, index + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function readable(foreground: string, background: string) {
  const a = light(foreground) + 0.05,
    b = light(background) + 0.05
  const ratio = Math.max(a, b) / Math.min(a, b)
  assert.ok(ratio >= 4.5, foreground + ' on ' + background + ' · ' + ratio.toFixed(2))
}
test('the court, brand, splash and share palette use the same swatches', () => {
  assert.deepEqual(
    [paint.court, paint.ball, paint.night, paint.chalk, paint.orange, paint.violet],
    ['#2148f5', '#d8ff3e', '#0c1240', '#f5f6ff', '#ff5b3d', '#7440ee'],
  )
  for (const ink of [paint.ink, paint.website, paint.textDay, paint.shareInk])
    assert.equal(ink, paint.night)
  assert.equal(paint.launch, paint.court)
  assert.equal(paint.text, paint.chalk)
  assert.equal(court.baseFace, paint.court)
  readable(paint.night, paint.orange)
  readable(paint.chalk, paint.violet)
})
for (const palette of ['base', 'electric', 'clay', 'mint', 'violet'] as const) {
  test(palette + ' headings and buttons work on the court and in both modes', () => {
    const face = court[`${palette}Face`],
      deep = court[`${palette}Deep`]
    const accent = palette === 'base' ? paint.ball : court[`${palette}Light`]
    for (const bg of [face, deep]) {
      readable(paint.chalk, bg)
      readable(accent, bg)
    }
    for (const bg of [paint.white, paint.chalk, paint.panelDay]) readable(deep, bg)
    for (const bg of [paint.night, paint.surface, paint.panel]) {
      readable(accent, bg)
      readable(palette === 'base' ? paint.accent : court[`${palette}Focus`], bg)
    }
    readable(paint.night, accent)
  })
}
