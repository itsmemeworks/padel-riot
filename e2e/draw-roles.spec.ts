import { test, expect, type Locator, type Page } from '@playwright/test'
import { parseScore } from '../shared/csv'
import { shift } from '../shared/model'
import { players } from './match-players'
import { contrast, picture } from './readability'

async function organiser(page: Page, row: Locator, scene: string, name: string) {
  const person = row.locator('.person-link').filter({ has: page.locator('.admin-mark') })
  await expect(person).toContainText(name)
  const shield = person.getByRole('img', { name: 'Organiser' }).locator('svg')
  await expect(shield).toBeVisible()
  await person.scrollIntoViewIfNeeded()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      colorScheme === 'dark' ? 'night' : 'day',
    )
    const text = await contrast(person)
    const mark = await contrast(shield)
    console.log(scene, colorScheme, 'player', text.toFixed(2), 'organiser', mark.toFixed(2))
    expect.soft(text, scene + ' player').toBeGreaterThanOrEqual(4.5)
    expect.soft(mark, scene + ' shield').toBeGreaterThanOrEqual(3)
    await picture(page, scene + '-' + colorScheme)
  }
}

for (const scene of ['rest', 'first-court', 'second-court', 'teams']) {
  test('the organiser stays legible in the draw and record · ' + scene, async ({ page, browser }) => {
    const two = scene.endsWith('-court')
    const size = two ? 8 : scene === 'rest' ? 5 : 4
    const s = await players(browser, page, size)
    try {
      // Earlier appearances move the other four to the second court.
      if (scene === 'first-court') {
        await s.act(0, {
          type: 'history',
          rows: [
            {
              booking: { ...s.booking, day: shift(s.booking.day, -8) },
              slots: s.roster.slice(1, 5),
              score: parseScore('6-3 6-4'),
            },
          ],
        })
      }
      const game = (
        await s.act(0, { type: 'book', booking: s.booking, secondCourt: two ? 'East' : undefined })
      ).game!
      for (let i = 0; i < size; i++) await s.act(i, { type: 'answer', game, yes: true })
      await s.via(0, 'match/' + game + '/pick')
      const sheet = page.locator('.pick-sheet')
      if (two) {
        const court = scene === 'first-court' ? '.pick-lilac' : '.pick-violet'
        await expect(sheet.locator(court + ' .person-link')).toHaveCount(4)
        await organiser(page, sheet.locator(court), scene, 'You')
        return
      }
      const rest = scene === 'rest'
      await organiser(page, sheet.locator(rest ? '.pick-run.off' : '.pick-faces'), scene, 'You')
      await page.goto('about:blank')
      await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: true })
      if (!rest) await s.act(0, { type: 'pair', game })
      await s.via(0, 'receipts/' + game)
      await page.getByRole('button', { name: 'Just tell me', exact: true }).click()
      await page.getByRole('button', { name: 'Record', exact: true }).last().click()
      const entry = page.locator('.pick-entry')
      if (rest) {
        await organiser(page, entry.locator('.pick-run.off'), 'rested', 'Maya')
      } else {
        const pairs = entry.locator('.pair-item')
        await expect(pairs).toHaveCount(3)
        for (const pair of await pairs.all()) await expect(pair.locator('.person-link')).toHaveCount(4)
        await organiser(page, entry.locator('[data-picked=true]'), 'chosen', 'Maya')
        await organiser(page, entry.locator('[data-picked=false]').first(), 'other', 'Maya')
      }
    } finally {
      await s.cleanup()
    }
  })
}
