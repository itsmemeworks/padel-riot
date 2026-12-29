import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo, simulateCup } from '../shared/demo.js'
import { change } from '../shared/play.js'
import { cupDays } from '../shared/cup-desk.js'
import { cupStory } from '../shared/cup-race.js'
import { previewLanguage } from '../src/language.js'
import { awardWords, cupAnnouncement, seasonCard } from '../src/season-card.js'
test('a custom Cup title supplies its own article only once during the reveal', () => {
  assert.equal(cupAnnouncement('Season 1'), 'Season 1 goes to…')
  assert.equal(cupAnnouncement('Winter Cup'), 'The Winter Cup goes to…')
  assert.equal(cupAnnouncement('The Thursday Cup'), 'The Thursday Cup goes to…')
  assert.equal(cupAnnouncement('the Golden Racket'), 'The Golden Racket goes to…')
  assert.equal(cupAnnouncement('Thea Cup'), 'The Thea Cup goes to…')
})
test('the reveal preserves the full title when the translation has no article', () => {
  try {
    previewLanguage('es', { 'The {0} goes to…': '{0} es para…' })
    assert.equal(cupAnnouncement('The Thursday Cup'), 'The Thursday Cup es para…')
  } finally {
    previewLanguage('en', {})
  }
})
const at = Date.parse('2026-12-23T21:00:00Z')
test('the Cup image and clipboard both start with a minimal anonymous model', () => {
  const { group: g, me } = makeDemo(at, 8)
  g.name = 'Example Squad'
  change(g, me, { type: 'cup', format: 'mini', title: 'Example League' }, at)
  simulateCup(g, at, true)
  const c = g.cups[0]
  const desk = cupDays(g, c, at)
  const awards = cupStory(g, c, at)?.awards
  assert.ok(awards?.length)
  for (const p of g.players) {
    p.name = 'Example Name'
    p.courtName = 'Example'.slice(0, 6)
    p.photo = 'https://example.invalid/avatar.jpg'
  }
  for (const award of [undefined, ...awards]) {
    const data = seasonCard(g, c, desk, false, true, award)
    assert.equal(data.rows.length, award ? award.players.length : desk.rows.length)
    const json = JSON.stringify(data)
    assert.doesNotMatch(json, /Example|Exampl|https?:|photo|avatar|colour|club|fixture/i)
    for (const p of g.players) assert.ok(!json.includes(JSON.stringify(p.id)))
    for (const r of data.rows) assert.deepEqual(Object.keys(r.person).sort(), ['name', 'number'])
    const named = seasonCard(g, c, desk, true, false, award)
    assert.match(named.text, /Exampl/)
    assert.doesNotMatch(named.text, /Example|https?:/)
    if (award) {
      assert.equal(named.rows.length, award.players.length)
      for (const row of named.rows) assert.deepEqual(Object.keys(row), ['person'])
    } else assert.ok(named.rows.length <= 5)
  }
})

test('Cup honour values agree with one point without rewriting the saved metric', () => {
  const { group: g, me } = makeDemo(at, 8)
  change(g, me, { type: 'cup', format: 'mini', title: 'Example League' }, at)
  const c = g.cups[0]
  const desk = cupDays(g, c, at)
  for (const [kind, metric, line] of [
    ['pair', '{0} pts · Game difference {1}', '1 pt · Game difference 2'],
    ['rise', '+{0} pts in the second half', '+1 pt in the second half'],
    ['second', '{0} pts', '1 pt'],
  ] as const) {
    const award = { kind, title: 'Award', players: [me], metric, value: 1, extra: 2 }
    assert.equal(awardWords(award, desk)[2], line)
    const card = seasonCard(g, c, desk, false, false, award)
    assert.equal(card.kind, 'award')
    assert.equal(card.line, line)
    assert.equal(award.metric, metric)
    assert.equal(awardWords({ ...award, value: 10 }, desk)[2], line.replace('1 pt', '10 pts'))
  }
})
