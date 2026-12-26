import { expect } from '@playwright/test'
import { it } from './intercepted'
import { players, fits } from './match-players'

it('a player can undo a changed reply while the four are open, but not after a pick', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 5; i++) await s.act(i, { type: 'answer', game, yes: true })
    await s.via(0, 'match/' + game)
    const out = page.locator('.match-rsvp .rsvp button').last()
    await out.click()
    const undo = page.getByRole('button', { name: 'Undo', exact: true })
    await expect(undo).toBeVisible()
    await undo.focus()
    await expect(out).toHaveAttribute('aria-pressed', 'true')
    await fits(page)
    await undo.click()
    await expect(undo).toHaveCount(0)
    await expect
      .poll(async () => (await s.get()).group.games.find((m) => m.id === game)?.answers[s.roster[0]])
      .toBe(true)
    await expect(out).toHaveAttribute('aria-pressed', 'false')
    await out.click()
    await expect(undo).toBeVisible()
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: true })
    await page.evaluate(() => window.dispatchEvent(new Event('riot:refresh')))
    await expect(undo).toHaveCount(0)
    expect((await s.get()).group.games.find((m) => m.id === game)?.answers[s.roster[0]]).toBe(false)
  } finally {
    await s.cleanup()
  }
})

it('a simultaneous change to the venue can be combined with a new court, for review only', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    await s.via(0, 'edit/' + game)
    const court = page.getByRole('textbox', { name: 'Court', exact: true })
    await court.fill('East')
    await s.act(0, { type: 'edit', game, booking: { ...s.booking, venue: 'Dock' } })
    await page.evaluate(() => window.dispatchEvent(new Event('riot:refresh')))
    const both = page.getByRole('button', { name: 'Review both changes' })
    await expect(both).toBeVisible()
    await expect(page.locator('.edit-compare')).toContainText('Dock')
    await expect(page.locator('.edit-compare')).toContainText('East')
    await fits(page)
    await both.click()
    await expect(court).toHaveValue('East')
    const persisted = async () => (await s.get()).group.games.find((m) => m.id === game)
    expect((await persisted())?.court).toBe('West')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect.poll(persisted).toMatchObject({ court: 'East', venue: 'Dock' })
  } finally {
    await s.cleanup()
  }
})

it('a self-hosted player sees no pass row or checkout, even on an account deep link', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.via(0, 'account')
    await expect(page.locator('[data-account=pass]')).toHaveCount(0)
    await s.via(0, 'account/pass')
    await expect(page.getByRole('heading', { name: 'Nothing to pay here.' })).toBeVisible()
    await expect(page.getByTestId('open-checkout')).toHaveCount(0)
    await fits(page)
    await page.getByRole('button', { name: 'Back to your account' }).click()
    await expect(page).toHaveURL(/\/account$/)
  } finally {
    await s.cleanup()
  }
})
