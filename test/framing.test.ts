import assert from 'node:assert/strict'
import { test } from 'node:test'
import { frameCourts, outline, type Room } from '../src/website/framing'
import { SCENES } from '../src/website/scenes'

const TOUR = [
  [0, 0, 0],
  [-30, 3, -13],
  [-27, -4, 21],
  [5, -8, -35],
  [-58, 9, 4],
]
test('the court stays inside its room in every scene and window shape', () => {
  for (const [width, height] of [
    [901, 1200],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1876, 1290],
    [2560, 1300],
    [3440, 1440],
  ])
    for (const left of [0.28, 0.4, 0.56])
      for (const scene of SCENES.filter((s) => !s.flow && !s.pane)) {
        const aspect = width / height
        const room: Room = { left, right: 0.975, top: 84 / height, bottom: 1 - 80 / height }
        const courts = scene.away ? TOUR : [[0, 0, 0]]
        const view = frameCourts(scene.beside, aspect, room, courts)
        const box = outline(view, aspect, courts)
        const where = `${scene.id} at ${width}×${height}, words up to ${left}`
        const near = 0.004
        assert.ok(box.left + view.sx! >= room.left - near, where + ': off the left')
        assert.ok(box.right + view.sx! <= room.right + near, where + ': off the right')
        assert.ok(box.top + view.sy! >= room.top - near, where + ': under the header')
        assert.ok(box.bottom + view.sy! <= room.bottom + near, where + ': under the bar')
        const fills = Math.max(
          (box.right - box.left) / (room.right - room.left),
          (box.bottom - box.top) / (room.bottom - room.top),
        )
        assert.ok(fills > 0.97, where + ': smaller than it needs to be')
      }
})
