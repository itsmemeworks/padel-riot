import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo } from '../shared/demo.js'
import { highlights, storyIndex } from '../shared/highlights.js'
import { history } from '../shared/model.js'
import { targets } from '../shared/stats.js'

const now = Date.parse('2026-12-19T18:00:00Z')

test('the squad and each viewer get the same season and month as a standalone recap', () => {
  const { group: g } = makeDemo(now, 16)
  const games = history(g, now)
  g.players[4].retired = true
  games[1].starts = games[0].starts
  games[1].day = games[0].day
  games[3].cancelled = true
  const period = games[0].day.slice(0, 7)
  const players = new Map(g.players.map((p, i) => [p.id, i]))
  const caller = g.players.find(
    (p) =>
      !games[0].slots.includes(p.id) &&
      games.some((m) => m.day.startsWith(period) && m.slots.includes(p.id)),
  )!
  games[0].predictions[caller.id] = { winner: 0, sets: [2, 0] }
  for (const id of [caller.id, g.players[4].id, g.owner]) {
    const table = storyIndex(g, now, id, targets(g, id, now), players)
    for (const key of [period.slice(0, 4), period]) {
      for (const viewer of [id, undefined]) {
        const expected = highlights(g, key, viewer, now)
        const pages = table.pages[viewer ? key + '-me' : key]
        assert.deepEqual(
          pages.map((p) => ({
            title: table.vocabulary[p.label],
            figure: p.value,
            note: table.vocabulary[p.note],
            values: p.args,
            people: p.people.map((i) => g.players[i].id),
            color: p.tone,
            awards: p.awards?.map((i) => table.vocabulary[i]),
          })),
          expected,
        )
      }
    }
  }
})
