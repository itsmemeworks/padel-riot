import { expect, test, type Page } from '@playwright/test'
import { name, shift } from '../shared/model'
import { parseScore } from '../shared/csv'
import { players } from './match-players'
import { picture } from './readability'

async function compare(page: Page, scene: string, expected: string[]) {
  const league = page.locator('.home-league')
  const panel = page.locator('.home-rivals')
  await expect(league).toBeVisible()
  const shown = await panel.isVisible()
  await picture(page, 'court-' + scene)
  const subject = shown ? panel : page.locator('.home-marks')
  await subject.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await picture(page, scene)
  if (shown) {
    await expect(panel).toBeInViewport({ ratio: 0.99 })
    const clear = await panel.locator('.versus-line').evaluateAll((rows) =>
      rows.every((row) => {
        const { left, width, top, bottom } = row.getBoundingClientRect()
        const x = left + width / 2
        return [top + 4, bottom - 4].every((y) => row.contains(document.elementFromPoint(x, y)))
      }),
    )
    expect.soft(clear, scene).toBe(true)
  }
  expect.soft(shown, scene).toBe(expected.length > 0)
  const people = await panel.locator('.versus-line b').allTextContents()
  expect.soft(people.sort(), scene).toEqual([...expected].sort())
}

test('Home compares the reviewer with the pair across the net', async ({ page }) => {
  await page.goto('/#demo/home')
  await expect(page.locator('.night-hook').first()).toContainText('6–1')
  await compare(page, 'review-opponents', ['Finn', 'Ruby'])
})

test('Home follows the replies, selected players and revealed teams', async ({ page, browser }) => {
  const s = await players(browser, page, 5)
  try {
    // Two complete cycles give everyone eight results. All five qualify
    // for a league place and have met each other across the net.
    await s.act(0, {
      type: 'history',
      rows: Array.from({ length: 2 * s.roster.length }, (_, i) => ({
        booking: { ...s.booking, day: shift(s.booking.day, i - 20) },
        slots: Array.from({ length: 4 }, (_, j) => s.roster[(i + j) % s.roster.length]),
        score: parseScore('6-3 6-4'),
      })),
    })
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (const i of [0, 1, 4]) await s.act(i, { type: 'answer', game, yes: true })
    await s.act(2, { type: 'answer', game, yes: false })
    await s.via(0, '')
    await compare(page, 'replies', ['Finn', 'Ruby'])
    await page.goto('about:blank')
    for (const i of [2, 3]) await s.act(i, { type: 'answer', game, yes: true })
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: true })
    const current = async () => (await s.get()).group.games.find((m) => m.id === game)!
    const locked = await current()
    const group = (await s.get()).group
    const visit = async (id: string, paired: boolean, expected: string[]) => {
      const role = expected.length ? 'player-' + s.roster.indexOf(id) : 'reserve'
      const label = (paired ? 'paired-' : 'locked-') + role
      const viewer = await s.via(s.roster.indexOf(id), '')
      await compare(viewer, 'waiting-' + label, [])
      await viewer.goto(s.paths + 'match/' + game)
      await viewer.getByRole('button', { name: 'Just tell me', exact: true }).click()
      await expect(viewer.locator('.match-primary')).toBeVisible()
      await viewer.goto(s.paths)
      await compare(
        viewer,
        label,
        expected.map((other) => name(group, other)),
      )
      await viewer.goto('about:blank')
    }
    await visit(locked.slots[0], false, locked.slots.slice(1))
    await visit(locked.waiting[0], false, [])
    await s.act(0, { type: 'pair', game })
    const teams = await current()
    await visit(teams.slots[0], true, teams.slots.slice(2))
    await visit(teams.slots[2], true, teams.slots.slice(0, 2))
    await visit(teams.waiting[0], true, [])
  } finally {
    await s.cleanup()
  }
})
