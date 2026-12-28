import { test, expect, type Locator } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { history, type Game } from '../shared/model'
import { record } from '../shared/stats'
import { picture } from './readability'

test('Recent matches and score details use the viewer for You', async ({ page }) => {
  const { group } = makeDemo()
  const games = history(group)
  const names = new Map(group.players.map((p) => [p.id, p.name]))
  const recent = (id: string) => record(games, id).played.slice(-4).reverse()
  const other = group.order.find(
    (id) => !['p0', 'p2'].includes(id) && recent(id).some((m) => !m.slots.includes('p0')),
  )
  expect(other).toBeTruthy()
  const team = (ids: string[]) => ids.map((id) => (id === 'p0' ? 'You' : names.get(id))).join(' & ')

  async function check(rows: Locator, expected: Game[], label: string) {
    await expect(rows).toHaveCount(expected.length)
    await rows.first().evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await picture(page, label)
    const actual = await rows.evaluateAll((els) =>
      els.map((el) =>
        Array.from(el.querySelectorAll('.q-result-row'), (side) => ({
          pair: side.querySelector(':scope > b')?.textContent,
          games: Array.from(side.querySelectorAll('b[data-won]'), (n) => Number(n.textContent)),
        })),
      ),
    )
    const wanted = expected.map((m) =>
      [0, 1].map((side) => ({
        pair: team(m.slots.slice(2 * side, 2 * side + 2)),
        games: m.score!.sets.map((set) => set[side]),
      })),
    )
    console.log(
      'Player rows',
      label,
      actual.map((row) => row.map((s) => s.pair).join(' / ')),
    )
    expect.soft(actual, label).toEqual(wanted)
  }
  for (const id of ['p2', 'p0', other!]) {
    await page.goto('/?lang=en#demo/player/' + id)
    const player = page.locator('.player-page')
    const last = recent(id)
    await check(player.locator('.q-games > .q-result'), last, id + '-recent')
    const sections = player.locator('.player-sections')
    if (await sections.isVisible())
      await sections.getByRole('button', { name: 'Scores', exact: true }).click()
    const scores = player.locator('.player-finishes')
    await scores.getByRole('button', { name: /^Games won/ }).click()
    await check(scores.locator('.q-games > .q-result'), last.slice(0, 3), id + '-scores')
  }
})
