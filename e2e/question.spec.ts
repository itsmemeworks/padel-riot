import { expect, test, type Page } from '@playwright/test'
import { players, fits } from './match-players'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const question = (page: Page) => page.getByRole('checkbox', { name: 'I can', exact: true })
test('the author can ask without voting or opt in, anyone can change their answer and only the host or author can close', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 5)
  try {
    const host = await s.via(1, 'ask')
    await expect(question(host)).not.toBeChecked()
    if (host.viewportSize()!.width < 600) await expect(host.locator('.club-header .bounds')).toBeHidden()
    await fits(host)
    await button(host, 'Ask everyone').click()
    await expect(host).toHaveURL(/ask\/detail\//)
    const first = (await s.get()).group.polls![0]
    expect(first.votes).toEqual({})
    await expect(button(host, 'I can')).toHaveAttribute('aria-pressed', 'false')
    await expect(button(host, 'We’ve booked it')).toBeVisible()
    await expect(button(host, 'Nudge')).toBeVisible()
    const other = await s.via(3, 'ask/detail/' + first.id)
    await expect(button(other, 'We’ve booked it')).toHaveCount(0)
    await expect(other.locator('.find-close')).toHaveCount(0)
    await button(other, 'I can’t').click()
    await expect(button(other, 'I can’t')).toHaveAttribute('aria-pressed', 'true')
    await button(other, 'I can').click()
    await expect(button(other, 'I can')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(async () => Object.values((await s.get()).group.polls![0].votes)).toEqual([true])
    await s.via(0, 'ask/detail/' + first.id)
    await page.locator('.find-close').click()
    await expect(button(page, 'Keep it open')).toBeFocused()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Close it' }).click()
    await expect(page).toHaveURL(/matches$/)
    await s.via(0, 'ask')
    await page.locator('.vote-author').click()
    await expect(question(page)).toBeChecked()
    await button(page, 'Ask everyone').click()
    await expect(button(page, 'I can')).toHaveAttribute('aria-pressed', 'true')
    const second = (await s.get()).group.polls![0]
    expect(second.votes).toEqual({ [second.by]: true })
    expect((await s.get()).group.games).toHaveLength(0)
    await fits(page)
    await button(page, 'We’ve booked it').click()
    await expect(page.locator('.app.club')).toHaveAttribute('data-moment', 'agree')
    await expect(page.locator('.booking-page .ask-cap time')).toHaveAttribute('datetime', second.day)
    await expect(page.locator('.when-clock input[type=date]')).toHaveCount(0)
    await expect(page.locator('.when-clock input[type=time]')).toHaveValue(second.time)
    await expect(page.locator('.when-clock .date-strip')).toHaveCount(0)
    await expect(button(page, 'Tell everyone')).toBeDisabled()
    await page.locator('.court-confirm').click()
    await expect(button(page, 'Tell everyone')).toBeEnabled()
    await button(page, 'Half an hour later').click()
    await expect(button(page, 'Tell everyone')).toBeDisabled()
    await page.locator('.court-confirm').click()
    await button(page, 'Tell everyone').click()
    await expect.poll(async () => (await s.get()).group.games.length).toEqual(1)
    const g = (await s.get()).group
    expect(g.polls ?? []).toHaveLength(0)
    expect(g.games[0].answers).toEqual({})
    expect(g.games[0].day).toEqual(second.day)
    expect(g.games[0].time).not.toBe(second.time)
  } finally {
    await s.cleanup()
  }
})
