import { expect, test } from '@playwright/test'
import { fits, players } from './match-players'
import { shift } from '../shared/model'

test('the losing pair can choose an excuse, see it on the result and in private Wrapped, then remove it', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.act(0, {
      type: 'history',
      rows: [
        {
          booking: { ...s.booking, day: shift(s.booking.day, -7) },
          slots: s.roster,
          score: {
            sets: [
              [3, 6],
              [4, 6],
            ],
            timed: false,
            tiebreak: false,
          },
        },
      ],
    })
    const id = (await s.get()).group.games[0].id
    await s.via(0, 'match/' + id)
    const line = 'The glass moved.'
    const card = page.locator('.match-excuse')
    const field = card.getByRole('textbox', { name: 'Excuse of the night' })
    await expect(field).toBeVisible({ timeout: 5000 })
    await field.fill('One two three four five six seven')
    const send = card.getByRole('button', { name: 'Post excuse' })
    await expect(send).toBeDisabled()
    await card.getByRole('button', { name: line }).click()
    await expect(field).toHaveValue(line)
    await send.click()
    await expect(card.getByRole('textbox')).toHaveCount(0)
    await expect(card.getByText(line)).toBeVisible()
    await fits(page)
    const other = await s.via(2, 'match/' + id)
    await expect(other.locator('.match-excuse')).toContainText(line)
    await expect(other.locator('.match-excuse input')).toHaveCount(0)
    await page.goto(s.paths + 'chat/' + id)
    await expect(page.locator('.post').filter({ hasText: line })).toContainText('Excuse of the night')
    await page.goto(s.paths + 'wrapped')
    const podium = page.locator('.wrap-excuses')
    await expect(podium).toContainText(line)
    await podium.getByRole('button', { name: 'Share' }).click()
    const exportSheet = page.locator('dialog.q-picture')
    await expect(exportSheet.locator('.q-print img')).toHaveAttribute('alt', /reactions/)
    await expect(exportSheet.locator('.q-print img')).not.toHaveAttribute('alt', /The glass moved/)
    await expect(exportSheet).not.toContainText(line)
    await page.keyboard.press('Escape')
    await expect(exportSheet).toHaveCount(0)
    await fits(page)
    await podium.getByRole('button', { name: /View match/ }).click()
    await card.getByRole('button', { name: 'Remove message' }).click()
    await page
      .getByRole('alertdialog', { name: 'Remove message' })
      .getByRole('button', { name: 'Remove message', exact: true })
      .click()
    await expect(field).toBeVisible()
    await page.goto(s.paths + 'wrapped')
    await expect(page.locator('.wrapped-stage')).toBeVisible()
    await expect(podium).toHaveCount(0)
  } finally {
    await s.cleanup()
  }
})
