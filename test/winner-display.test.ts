import assert from 'node:assert/strict'
import test from 'node:test'
import { parseScore } from '../shared/csv.js'
import { makeDemo } from '../shared/demo.js'
import { scoreLine } from '../shared/model.js'
import { change, round } from '../shared/play.js'
import { finishStats } from '../shared/finish.js'
import { cupStory, sampleScores } from '../shared/cup-race.js'

const at = Date.UTC(2026, 11, 7, 20)
for (const [input, expected, timed] of [
  ['6-4 6-2', '6–4  6–2', 'no'],
  ['4-6 2-6', '6–4  6–2', 'no'],
  ['6-1 2-6 4-6', '1–6  6–2  6–4', 'no'],
  ['2-6 6-1 6-3', '2–6  6–1  6–3', 'no'],
  ['4-6 6-1 [8-10]', '6–4  1–6  [10–8]', 'no'],
  ['7-5 1-6 [12-10]', '7–5  1–6  [12–10]', 'no'],
  ['3-5', '5–3', 'yes'],
  ['4-2', '4–2', 'yes'],
  ['6-2 3-6', '6–2  3–6', 'yes'],
])
  test('the confirmed headline agrees with the celebration for ' + input, () => {
    const g = makeDemo(at, 5).group
    const m = g.games.find((x) => x.id === 'score')!
    const game = m.id
    const score = parseScore(input, timed)
    const saved = structuredClone(score)
    change(g, m.slots[0], { type: 'score', game, score }, at)
    const initial = g.notices.find((n) => n.title === 'Score posted' && n.game === game)!
    assert.ok(initial.body.includes(scoreLine(saved)))
    for (const id of m.slots.slice(1))
      change(g, id, { type: 'approve', round: round(m), game, change: false }, at)
    const notice = g.notices.find((n) => n.title === 'Score confirmed' && n.game === game)!
    assert.equal(notice.copy?.body?.values[2], expected)
    assert.ok(notice.body.endsWith(expected))
    for (const id of m.slots) assert.equal(finishStats(g, m, id, at).sets.join('  '), expected)
    assert.deepEqual(m.score, saved)
  })

test('each named winning pair gets its own score first in the Cup preview', () => {
  const g = makeDemo(at, 4).group
  change(g, g.owner, { type: 'cup', title: 'Friday', format: 'mini' }, at)
  const story = cupStory(g, g.cups[0], at)!
  const preview = story.preview!
  assert.deepEqual(
    preview.scenarios.map((s) => s.score),
    ['6–4  6–4', '6–4  4–6', '6–4  6–4'],
  )
  assert.deepEqual(new Set(preview.scenarios[0].leaders), new Set(preview.teams.slice(0, 2)))
  assert.deepEqual(new Set(preview.scenarios[2].leaders), new Set(preview.teams.slice(2)))
  assert.equal(scoreLine(sampleScores[2]), '4–6  4–6')
})
