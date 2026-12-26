import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { courtLayout, courtLabels, coinBox, touches } from '../src/court-layout.ts'

test('Every view, light and playing surface uses the image paired with its camera', () => {
  const seen = new Set<string>()
  for (const camera of ['side', 'corner', 'tall', 'plan', 'low'] as const) {
    for (const turf of ['blue', 'green', 'mint', 'violet', 'brick', 'pink', 'clay'] as const) {
      const plate = courtLayout(camera, 'partners', 'work', false, 358, 4, 1.7, turf)
      for (const key of [plate.key, plate.key.replace('-day', '-night')]) {
        assert.ok(existsSync('design/assets/court/' + key + '.webp'), key)
        seen.add(key)
      }
    }
  }
  assert.equal(seen.size, 70)
})
test('Crowded courts switch labels to a key before covering another label or face', () => {
  for (const view of ['tall', 'side', 'corner'] as const)
    for (const layout of ['partners', 'baseline', 'net', 'squad'] as const)
      for (const width of [288, 358, 600, 920])
        for (const dark of [false, true])
          for (const zoom of [1, 2]) {
            const count = layout === 'net' ? 5 : layout === 'squad' ? 24 : 4
            const { targets, height } = courtLayout(view, layout, 'replies', dark, width, count, 2)
            const names = Array.from({ length: count }, () => 'Winnie')
            assert.equal(targets.length, Math.min(count, 10))
            const boxes = targets.map(coinBox)
            const tags = courtLabels(width, height, targets, names, (t, s) => s * t.length * 0.63, zoom)
            for (const tag of tags) {
              if (!tag) continue
              assert.ok(
                !boxes.some((box) => touches(box, tag)),
                JSON.stringify({ tag, view, width, layout, dark }),
              )
              assert.ok(
                tag.top >= 0 && tag.left >= 0 && tag.left + tag.w <= width && tag.top + tag.h <= height,
              )
              boxes.push(tag)
            }
            if (width >= 358 && zoom === 1 && layout === 'partners')
              assert.ok(tags.every(Boolean), JSON.stringify({ width, dark, view, tags }))
          }
})
test('Night courts follow the moment and show no ghosts on an empty stage', () => {
  const scene = courtLayout('side', 'empty', 'five', true, 358, 0)
  assert.equal(scene.key, 'side-pink-night')
  assert.deepEqual(scene.targets, [])
})
