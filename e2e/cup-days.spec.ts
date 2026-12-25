import { expect, test, type Page } from '@playwright/test'
import { players, fits } from './match-players'
const tap = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
test('before the first draw the organiser confirms a frozen roster while members only play locally', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    const p = await s.via(1, 'cups')
    await tap(p, 'Play a pretend one').click()
    await expect(p).toHaveURL(/cups\/preview$/)
    await expect(p.getByText('Pretend', { exact: true })).toBeVisible()
    await tap(p, 'Back one').click()
    await tap(p, 'Back one').click()
    await expect(tap(p, 'Play match 1')).toBeVisible()
    await tap(p, 'Skip to the end').click()
    await expect(p.locator('main')).toContainText('Tell Maya')
    await expect(tap(p, 'Start a Cup')).toHaveCount(0)
    await tap(p, 'Again').click()
    await expect(tap(p, 'Play match 1')).toBeVisible()
    expect((await s.get()).group.cups).toHaveLength(0)
    await s.via(0, 'cups')
    await tap(page, 'Start a Cup').click()
    await expect(page).toHaveURL(/cups\/start$/)
    await page.getByRole('radio', { name: /Full/ }).click()
    const title = 'Spring under the big red lighthouse by sea'
    await page.getByLabel('Call it something').fill(title)
    await tap(page, 'Start a Full Cup').click()
    const question = page.getByRole('dialog')
    await expect(question).toContainText('15 matches')
    await expect(question).toContainText('12 each')
    await tap(page, 'Not yet').click()
    expect((await s.get()).group.cups).toHaveLength(0)
    await tap(page, 'Start a Full Cup').click()
    await tap(page, 'Start it and tell everyone').click()
    await expect(page.locator('main h1')).toHaveText('Nought all round.')
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(5)
    await expect(page.locator('.season-place')).toHaveText(Array(5).fill('–'))
    const cups = (await s.get()).group.cups
    expect(cups).toHaveLength(1)
    expect(cups[0]).toMatchObject({ title, format: 'full', roster: s.roster })
    await fits(page)
    await fits(p)
  } finally {
    await s.cleanup()
  }
})
test('a Cup choice between start and confirmation is not a licence to change the entrants', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.via(0, 'cups/start')
    await tap(page, 'Start a Mini Cup').click()
    await expect(page.getByRole('dialog')).toContainText('4 matches')
    await s.act(0, { type: 'cup', format: 'mini', title: 'Tuesday Club' })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('main')).toContainText('Tuesday Club')
    expect((await s.get()).group.cups).toHaveLength(1)
  } finally {
    await s.cleanup()
  }
})
