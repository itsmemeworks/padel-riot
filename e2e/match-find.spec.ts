import { expect, test, type Page } from '@playwright/test'
import { players, fits } from './match-players'
import { shift } from '../shared/model'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function tab(p: Page, text: string) {
  const item = p.locator('.find-mobile-tabs').getByRole('button', { name: text })
  if (await item.isVisible()) await item.click()
}

test('five people find a time, a withdrawal blocks the handoff and a confirmed booking requests fresh replies', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async ({ text }: { text: string }) => {
          ;(window as any).shared = text
        },
      })
    })
    await s.via(0, 'matches')
    await button(page, 'Find a game').click()
    await page.locator('.find-dates input[type=date]').first().fill(s.booking.day)
    await page.locator('.find-dates input[type=date]').last().fill(shift(s.booking.day, 2))
    await button(page, 'Any time').click()
    await page.locator('.find-day').first().click()
    await expect(page.locator('.find-cell[aria-pressed=true]')).toHaveCount(6)
    await fits(page)
    await button(page, 'Start poll').click()
    await expect(page.locator('.find-host')).toContainText('1 of 5 replied')
    const p = (await s.get()).group.windows![0]
    const day = shift(s.booking.day, 1),
      key = day + '-eve'
    expect(p.votes[s.roster[0]]).not.toContain(s.booking.day + '-am')
    await button(page, 'Share').click()
    const message = await page.evaluate(() => (window as any).shared as string)
    expect(message).toContain('Nine Lobs')
    expect(message).toContain('#s/' + s.group + '/find/' + p.id)
    expect(message).not.toMatch(/#(join|device|recover)|[?&]token|Mate 1/)
    const other = await s.via(1, 'inbox')
    await other.locator('.notice').filter({ hasText: 'When are you free?' }).first().click()
    await expect(other).toHaveURL(s.paths + 'find/' + p.id)
    await other.locator('[data-slot="' + key + '"]').click()
    await button(other, 'Save availability').click()
    await expect(page.locator('.find-host')).toContainText('2 of 5 replied')
    await Promise.all(
      [2, 3, 4].map((i) =>
        s.act(i, { type: 'windowVote', poll: p.id, previous: null, choices: i === 4 ? [] : [key] }),
      ),
    )
    await expect(page.locator('.find-host')).toContainText('5 of 5 replied')
    await expect(other.locator('.find-results')).toContainText('Mate 4')
    await expect(button(other, 'Add booking')).toHaveCount(0)
    await expect(button(other, 'Close poll')).toHaveCount(0)
    await expect(page.locator('.find-result').first()).toHaveAttribute('data-choice', key)
    await expect(page.locator('.find-result').first()).toContainText('Mate 3')
    await button(page, 'Add booking').click()
    const save = button(page, 'Add match & ask the squad')
    const checkbox = page.getByRole('switch', { name: /I’ve booked this court/ })
    await expect(page.locator('.booking-page input[type=date]')).toHaveValue(day)
    await expect(page.locator('.booking-page input[type=time]')).toHaveValue('19:00')
    await expect(save).toBeDisabled()
    await page.locator('.booking-page input[type=time]').fill('15:00')
    await expect(page.locator('.booking-page [role=alert]')).toContainText('selected slot')
    await page.locator('.booking-page input[type=time]').fill('18:30')
    await checkbox.click()
    await expect(save).toBeEnabled()
    await s.act(3, { type: 'windowVote', poll: p.id, previous: [key], choices: [] })
    await expect(page.locator('.booking-page [role=alert]')).toContainText('Fewer than four')
    await expect(save).toBeDisabled()
    expect((await s.get()).group.games).toHaveLength(0)
    await s.act(3, { type: 'windowVote', poll: p.id, previous: [], choices: [key] })
    await expect(save).toBeEnabled()
    await fits(page)
    await save.click()
    await expect(page).toHaveURL(/\/match\//)
    await expect(other.getByText('This poll is closed.')).toBeVisible()
    const latest = (await s.get(1)).group
    expect(latest.windows).toEqual([])
    expect(latest.games).toHaveLength(1)
    expect(latest.games[0]).toMatchObject({ answers: {}, slots: [], records: [], day, time: '18:30' })
    await fits(other)
  } finally {
    await s.cleanup()
  }
})

test('long poll, bulk evenings, saved draft isolation, and a player declining every time', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    const start = s.booking.day
    const { windowId } = await s.act(1, { type: 'findGame', from: start, to: shift(start, 30) })
    await s.via(0, '')
    await button(page, 'Add my times').click()
    await expect(page.locator('.find-cell')).toHaveCount(21)
    await button(page, 'Evening 17:00 + · all dates').click()
    await expect(page.locator('.find-save')).toContainText('31 selected')
    await s.act(1, { type: 'windowVote', poll: windowId!, choices: [start + '-am'], previous: null })
    await expect(page.locator('.find-host')).toContainText('1 of 5 replied')
    await button(page, 'Next').click()
    await expect(page.locator('.find-cell[aria-pressed=true]')).toHaveCount(7)
    await button(page, 'Save availability').click()
    await expect(page.locator('.find-host')).toContainText('2 of 5 replied')
    await tab(page, 'My availability')
    await button(page, 'Clear').click()
    await s.act(0, {
      type: 'windowVote',
      poll: windowId!,
      choices: [start + '-am'],
      previous: Array.from({ length: 31 }, (_, i) => shift(start, i) + '-eve'),
    })
    await button(page, 'View latest reply').click()
    await expect(page.locator('.find-save')).toContainText('1 selected')
    await button(page, 'Clear').click()
    await button(page, 'No times work').click()
    await expect(page.locator('.find-people').filter({ hasText: 'No times work' })).toContainText('Maya')
    await expect(page.locator('.find-people').filter({ hasText: 'Still to reply' })).toContainText(
      'Mate 4',
    )
    await fits(page)
    await button(page, 'Close poll').click()
    await page
      .getByRole('alertdialog', { name: 'Close poll' })
      .getByRole('button', { name: 'Close poll', exact: true })
      .click()
    await expect(page).toHaveURL(s.paths + 'matches')
    await expect(page.locator('.find-preview')).toHaveCount(0)
    expect((await s.get(1)).group.games).toHaveLength(0)
  } finally {
    await s.cleanup()
  }
})

test('a full poll list gives the next step before a player fills out either form', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 4)
  try {
    for (let i = 0; i < 8; i++) {
      const from = shift(s.booking.day, i)
      await s.act(0, { type: 'findGame', from, to: from })
    }
    const warning = page.getByText('Eight polls are open. Close one before starting another.')
    await s.via(0, 'find')
    await expect(warning).toBeVisible({ timeout: 4000 })
    await expect(button(page, 'Start poll')).toHaveCount(0)
    await fits(page)
    await warning.locator('..').getByRole('button', { name: 'View all' }).click()
    await expect(page.locator('.find-preview')).toHaveCount(8)
    await page.goto(s.paths + 'ask')
    await expect(warning).toBeVisible()
    await expect(button(page, 'Send availability check')).toBeDisabled()
    await button(page, 'Court booked').click()
    await expect(warning).toHaveCount(0)
    await expect(button(page, 'Add match & ask the squad')).toBeEnabled()
  } finally {
    await s.cleanup()
  }
})
