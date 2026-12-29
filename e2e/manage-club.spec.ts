import { picture } from './readability'
import { expect, test } from '@playwright/test'
import { fits, players } from './match-players'

test('court clock is a draft, switches explain deletion and a count does not delete chat', async ({
  browser,
  page,
}) => {
  const { via, get, cleanup, act, booking } = await players(browser, page, 4)
  try {
    const game = (await act(0, { type: 'book', booking })).game!
    await act(2, { type: 'post', game, text: 'Who has the balls?' })
    const original = (await get()).group.games.find((m) => m.id === game)!
    await via(0, 'squad')
    await page.getByRole('button', { name: /Organiser panel/ }).click()
    await page.locator('[data-admin=setup]').click()
    const settings = page.locator('.admin-basic')
    const title = settings.locator('input').first()
    const name = 'North Wharf Padel Nights'.padEnd(42, 's')
    await title.fill(name)
    await page.locator('[data-admin=zone]').click()
    const search = page.getByRole('searchbox', { name: 'Search city or time zone' })
    await search.fill('No such town')
    await expect(page.locator('.town-miss')).toBeVisible()
    await search.fill('malaga')
    await page.locator('.town-index .town-group button').first().click()
    await expect(page.locator('dialog[open]')).toContainText('Matches already booked won’t move.')
    await page.locator('dialog[open] .primary').click()
    await expect(title).toHaveValue(name)
    await fits(page)
    expect((await get()).group.settings.timeZone).toBe('Europe/London')
    await settings.getByRole('button', { name: 'Save for everyone' }).click()
    await expect(page.getByText('Saved for everyone', { exact: true })).toBeVisible()
    await expect.poll(async () => (await get()).group.settings.timeZone).toBe('Europe/Madrid')
    const current = (await get()).group
    expect(current.name).toBe(name)
    expect(current.games.find((m) => m.id === game)?.starts).toBe(original.starts)
    await via(0, 'admin/rules')
    for (const [i, question] of ['Keep chat on', 'Keep photos on'].entries()) {
      await page.locator('.rule-switches .toggle').nth(i).click()
      const modal = page.locator('dialog[open]')
      await expect(modal).toContainText(question)
      await modal.getByRole('button', { name: question }).click()
      await expect(modal).toHaveCount(0)
    }
    await page.getByText('Just want less old chat?').click()
    await page.getByText('Keep 90 days', { exact: true }).click()
    await expect(page.locator('.review-amount')).toContainText('Nothing goes today.')
    expect((await get()).group.retainDays).not.toBe(90)
    await page.locator('.review-chats .primary').click()
    await expect.poll(async () => (await get()).group.retainDays).toBe(90)
    expect((await get()).group.settings).toMatchObject({ chat: true, photos: true })
    await fits(page)
  } finally {
    await cleanup()
  }
})

test('the organiser can cancel a private way back and withdraw an offer without changing anyone’s access', async ({
  browser,
  page,
}) => {
  const { via, get, cleanup, roster } = await players(browser, page, 3)
  try {
    const player = await via(1, 'admin')
    await expect(player.locator('.safety-centre')).toContainText('Only the organiser')
    await expect(player.locator('[data-admin]')).toHaveCount(0)
    await via(0, 'admin/members')
    const row = page.locator('.member-controls').filter({ hasText: 'Finn' })
    await row.locator('.member-choice').filter({ hasText: 'Finn' }).click()
    await expect(row).toContainText('Mate 1')
    // Access keys must not reach a group or a public feed via the system share sheet.
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: async () => {} })
    })
    await page.locator('[data-member=reconnect]').click()
    await page.getByRole('button', { name: 'Make a private link' }).click()
    const cancel = page.getByRole('button', { name: 'Cancel this link' })
    await expect(cancel).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy link', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Send it to / })).toHaveCount(0)
    await expect(page.locator('.settings-page')).not.toContainText(/https?:|#recover\//)
    await cancel.click()
    await expect(cancel).toHaveCount(0)
    await via(0, 'admin/handover/' + roster[1])
    await page.getByRole('button', { name: 'Offer it to Mate 1' }).click()
    await page.getByRole('button', { name: 'Send the offer' }).click()
    const retract = page.getByRole('button', { name: 'Take back the offer' })
    await expect(retract).toBeVisible()
    const other = await via(1, 'admin/handover')
    await expect(other.getByRole('button', { name: 'Take over the squad' })).toBeVisible()
    await retract.click()
    await expect(retract).toHaveCount(0)
    expect((await get(1)).group.owner).toBe(roster[0])
    await via(0, 'admin/delete')
    const close = page.locator('.account-deletion')
    await close.locator('input').fill('Nine Lob')
    const erase = close.getByRole('button', { name: 'Delete the squad' })
    await expect(erase).toBeDisabled()
    await close.locator('input').fill('Nine Lobs')
    await expect(erase).toBeEnabled()
    await erase.click()
    await page.locator('dialog[open]').getByRole('button', { name: 'Keep the squad' }).click()
    expect((await get()).group.players).toHaveLength(3)
    await fits(other)
    await fits(page)
  } finally {
    await cleanup()
  }
})

test('a private report goes to the right person and is acknowledged separately from acting on it', async ({
  browser,
  page,
}) => {
  const { via, get, cleanup, roster } = await players(browser, page, 3)
  try {
    const reporting = await via(1, 'squad/safety/' + roster[2])
    const safety = reporting.locator('.safety-centre')
    await safety.getByText('Report Jay', { exact: true }).click()
    await expect(safety).toContainText('Maya sees your name on it. Jay doesn’t.')
    await safety.getByRole('button', { name: 'Send the report' }).click()
    await expect(safety).toContainText('Report sent')
    await via(0, 'admin/reports')
    await expect(page.locator('.report-card')).toHaveCount(1)
    expect((await get(2)).group.concerns ?? []).toHaveLength(0)
    await page.getByRole('button', { name: 'Mark as looked at' }).click()
    await expect(page.locator('.report-review')).toBeVisible()
    await expect(page.locator('.report-card')).toHaveCount(0)
    const target = await get(2)
    expect(target.group.players.find((p) => p.id === target.me)?.limited).toBeFalsy()
    const issue = await via(1, 'squad/safety/' + roster[0])
    await issue.locator('.safety-centre [data-account=host]').click()
    await expect(issue).toHaveURL(/squad\/report-organiser$/)
    await expect(issue.getByRole('button', { name: 'Send the report' })).toHaveCount(0)
    await fits(issue)
    await fits(page)
  } finally {
    await cleanup()
  }
})

for (const width of [820, 1440]) {
  test(
    'organiser drafts survive every menu, Back, and a return from the town picker at ' + width,
    async ({ page, browser }) => {
      await page.setViewportSize({ width, height: width === 820 ? 1180 : 900 })
      const s = await players(browser, page, 4)
      try {
        await s.via(0, 'style')
        const draft = page.locator('.studio')
        const ask = page.getByRole('alertdialog', { name: 'Leave without saving?' })
        const palette = page.locator('button[data-palette=electric]')
        const greeting = draft.getByRole('textbox', { name: 'Greetings' })
        const tabs = page.locator('.style-tabs')
        const home = page.locator('.tab-bar [data-key="1"]:visible').first()
        await palette.click()
        await tabs.getByRole('button', { name: 'Banter' }).click()
        await greeting.fill('Ready, {name}?\nMeet at the net.')
        await picture(page, 'edited-' + width)
        const routes = page.locator(
          '.tab-bar button:visible, button[data-admin]:visible:not([data-admin=style])',
        )
        const count = await routes.count()
        expect(count).toBeGreaterThanOrEqual(5)
        for (let i = 0; i < count; i++) {
          const item = routes.nth(i)
          const label = await item.innerText()
          await item.click()
          await expect(ask, label).toContainText('Your changes to this squad style will be lost.')
          if (!i) await picture(page, 'keep-' + width)
          await page.keyboard.press('Escape')
          await expect(ask).toHaveCount(0)
          await expect(greeting).toHaveValue('Ready, {name}?\nMeet at the net.')
        }
        await tabs.getByRole('button', { name: 'Look' }).click()
        await expect(palette).toHaveAttribute('aria-pressed', 'true')
        await page.getByRole('button', { name: 'Save for everyone', exact: true }).click()
        await expect(draft).toHaveCount(0)
        await expect(ask).toHaveCount(0)
        await expect.poll(async () => (await s.get(0)).group.style?.palette).toBe('electric')
        await page.goto(s.paths + 'admin/setup')
        const title = page.locator('.admin-basic input').first()
        const original = await title.inputValue()
        await title.fill('Side court')
        await page.locator('[data-admin=zone]').click()
        await expect(page.locator('.town-index')).toBeVisible()
        await page.goBack()
        await expect(title).toHaveValue('Side court')
        await page.goBack()
        await expect(ask).toContainText('Your changes to the squad settings will be lost.')
        await picture(page, 'settings-back-' + width)
        await ask.getByRole('button', { name: 'Keep editing' }).click()
        await expect(title).toHaveValue('Side court')
        await title.fill(original)
        await home.click()
        await expect(ask).toHaveCount(0)
        await expect(title).toHaveCount(0)
        await page.goto(s.paths + 'admin/setup')
        await title.fill('Short draft')
        await home.click()
        await ask.getByRole('button', { name: 'Leave without saving?' }).click()
        await expect(title).toHaveCount(0)
        expect((await s.get(0)).group.name).toBe(original)
      } finally {
        await s.cleanup()
      }
    },
  )
}
