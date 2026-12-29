import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  cues,
  cast,
  position,
  settledAt,
  drawHeight,
  beatAt,
  restAt,
  teamAt,
} from '../src/draw-clock.js'
import type { RecordOfDraw } from '../shared/model'
const first = ['Ivo', 'Dev', 'Mila', 'Alba']
const second = ['Jo', 'Lumi', 'Eva', 'Leni']
const draw = (n = 5, two = false): RecordOfDraw => {
  const eligible = [...first, ...second, ...Array.from({ length: 16 }, (_, i) => 'u' + i)].slice(0, n)
  return {
    id: 'i',
    group: 'q',
    game: 'g',
    actor: 'Ivo',
    at: 1000,
    eligible,
    four: first,
    kind: 'rotation',
    queue: eligible.slice(two ? 8 : 4),
    previous: '',
    signature: '',
    companion: two ? { id: 'h', four: second } : undefined,
  }
}
test('Three beats share a server epoch. Ticks stop before the last note even on a late join', () => {
  assert.deepEqual([0, 769, 770, 1539, 1540, 2309, 2310].map(beatAt), [3, 3, 2, 2, 1, 1, 0])
  for (const teams of [true, false]) {
    const marks = cues(teams)
    assert.deepEqual(
      marks.filter((m) => m.kind === 'land').map((m) => m.at),
      teams ? [3480, 4730] : [3300, 4140, 4960],
    )
    assert.ok(marks.filter((m) => m.kind === 'tick').every((m) => m.at < (teams ? 6280 : 6835)))
    assert.equal(marks.at(-1)?.at, teams ? 7050 : 7650)
    assert.equal(marks.at(-1)?.kind, 'payoff')
  }
})
test('The same record mirrors for players on opposite teams without rearranging who won the draw', () => {
  const r = { ...draw(), kind: 'shuffle' as const }
  for (let i = 0; i < 4; i++) {
    const roles = cast(r, first[i])
    assert.deepEqual(roles.ready, [first[i], first[i ^ 1], ...first.slice(i < 2 ? 2 : 0, i < 2 ? 4 : 2)])
    assert.equal(roles.bench, false)
  }
  assert.equal(cast(r, 'Jo').bench, true)
  assert.deepEqual(first, draw().four)
  assert.deepEqual([3479, 3480, 4730, 4900, 6280, 7050].map(teamAt), [
    'row',
    'near',
    'far',
    'swap',
    'hold',
    'end',
  ])
})
test('The eighth place is never a reserve. The last invite on court two sees their own match', () => {
  const r = draw(9, true)
  const layout = cast(r, 'Leni')
  assert.equal(layout.game, 'h')
  assert.deepEqual(layout.ready, [...first, ...second])
  assert.deepEqual(
    [0, 3300, 4140, 4960, 5460, 7650].map((ms) => restAt(ms, 8)),
    [0, 3, 5, 7, 7, 8],
  )
  assert.deepEqual(
    [0, 3300, 4140, 4960, 5460, 7650].map((ms) => restAt(ms, 4)),
    [0, 1, 2, 3, 3, 4],
  )
  assert.deepEqual(layout.out, ['u0'])
  assert.equal(layout.bench, false)
})
test('Geometry is seekable, stable on pause and inside phone, tablet and wide stages, even with 24 replies', () => {
  for (const n of [4, 5, 9, 24])
    for (const r of [draw(n, n > 8), draw(n), { ...draw(n), kind: 'shuffle' as const }]) {
      const demo = cast(r, 'Ivo')
      for (const [w, h] of [
        [268, 252],
        [360, 404],
        [724, 689],
        [1280, 492],
      ]) {
        for (const time of [
          0, 770, 1950, 2400, 3300, 3550, 4270, 4730, 4900, 5460, 6000, 6350, 7050, 7650, 8200,
        ]) {
          const view = position(demo, w, h, time)
          assert.deepEqual(view, position(demo, w, h, time))
          assert.equal(new Set(view.people.map((p) => p.id)).size, demo.teams ? 4 : n)
          for (const { x, y, size, id } of view.people) {
            assert.ok(
              size > 0 && Math.abs(x) + size / 2 <= w / 2 + 1 && Math.abs(y) + size / 2 <= h / 2 + 1,
              [w, h, id, time, x, y, size].join(' '),
            )
          }
        }
      }
    }
})

test('Settled player targets leave space for names above and court aliases below', () => {
  for (const [w, available] of [
    [268, 215],
    [288, 215],
    [352, 215],
    [849, 215],
    [850, 215],
    [980, 215],
    [358, 439],
    [704, 664],
    [850, 260],
    [960, 436],
    [1376, 618],
  ]) {
    for (const r of [
      ...Array.from({ length: 21 }, (_, i) => draw(i + 4)),
      ...Array.from({ length: 17 }, (_, i) => draw(i + 8, true)),
      { ...draw(), kind: 'shuffle' as const },
    ]) {
      const roles = cast(r, 'Ivo')
      const h = Math.max(available, drawHeight(roles, w))
      const { people } = position(roles, w, h, settledAt(roles))
      for (const [i, p] of people.entries()) {
        const note = [w, h, r.kind, roles.all.length, p.id].join(' ')
        assert.ok(p.size >= 44, note)
        assert.ok(Math.abs(p.y) + p.size / 2 + 26 <= h / 2, note)
        for (const other of people.slice(i + 1)) {
          const reach = (p.size + other.size) / 2
          const width = (face: typeof p) =>
            Math.max(face.size, Math.min(124, face.captionWidth ?? face.size * 1.14))
          assert.ok(
            Math.abs(p.x - other.x) >= (width(p) + width(other)) / 2 + 2 ||
              Math.abs(p.y - other.y) >= reach + 54,
            note + ' and ' + other.id,
          )
        }
      }
    }
  }
})
