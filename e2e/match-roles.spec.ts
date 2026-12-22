import { expect, test } from '@playwright/test'
import { players, fits } from './match-players'

test('one booking opens two distinct courts and the player can leave from the other page', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 9)
  try {
    await s.via(0, 'book')
    await page.locator('.booking-page input[type=date]').fill(s.booking.day)
    await page.locator('.booking-page input[type=time]').fill(s.booking.time)
    await page.getByPlaceholder('Court 2', { exact: true }).fill('West')
    await page.getByRole('switch', { name: /Two courts/ }).click()
    const other = page.getByLabel('Second court', { exact: true })
    await other.fill('WEST')
    const book = page.getByRole('button', { name: 'Add match & ask the squad' })
    await expect(book).toBeDisabled()
    await other.fill('East')
    await fits(page)
    await book.click()
    await expect(page).toHaveURL(/\/match\//)
    const game = (await s.get()).group.games[0].id
    for (let i = 0; i < 9; i++) await s.act(i, { type: 'answer', game, yes: true })
    // Eight replies already enable locking. Wait for the organiser to see the
    // ninth too. A late change correctly invalidates the eight-player draw.
    await expect(page.getByText(/Reserves in order ·/)).toBeVisible()
    await page.getByRole('button', { name: 'Lock both courts' }).click()
    await expect(page.getByRole('button', { name: /View match · East/ })).toBeVisible()
    const west = (await s.get()).group.games.find((m) => m.id === game)!
    const east = (await s.get()).group.games.find((m) => m.id === west.session?.other)!
    expect(new Set([...west.slots, ...east.slots]).size).toBe(8)
    await page.getByRole('button', { name: 'Close game', exact: true }).click()
    await page.getByRole('button', { name: 'Draw & lock teams' }).click()
    await page.locator('.arena-overlay').getByRole('button', { name: 'View match' }).click()
    await expect(page.getByRole('button', { name: 'Draw & lock teams' })).toHaveCount(0)
    await fits(page)
    await page.getByRole('button', { name: /View match · East/ }).click()
    await expect(page).toHaveURL(s.paths + 'match/' + east.id)
    const player = east.slots.find((id) => id !== s.roster[0])!
    const visitor = await s.via(s.roster.indexOf(player), 'match/' + game)
    await visitor.getByRole('button', { name: 'Can’t play', exact: true }).first().click()
    await expect(
      visitor.getByRole('button', { name: 'Can’t play', exact: true }).first(),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect
      .poll(async () => (await s.get()).group.games.find((m) => m.id === east.id)?.slots)
      .toContain(west.waiting[0])
    const both = (await s.get()).group.games
    expect(both.flatMap((m) => m.slots)).not.toContain(player)
    expect(new Set(both.flatMap((m) => m.slots)).size).toBe(8)
    await expect(page.getByRole('button', { name: /View match · West/ })).toBeVisible()
    await fits(visitor)
  } finally {
    await s.cleanup()
  }
})

test('opted-in reserves get exactly one live offer when a player withdraws', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 6)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 6; i++) await s.act(i, { type: 'answer', game, yes: true })
    await s.via(0, 'match/' + game)
    await page.getByText('Reserve rules', { exact: true }).click()
    await page.getByRole('switch', { name: /Ask reserves first/ }).click()
    await page.getByLabel(/Stop offers/).selectOption('30')
    await page.getByRole('button', { name: 'Lock the four' }).click()
    await expect(page.getByRole('heading', { name: 'Four locked' })).toBeVisible()
    const match = (await s.get()).group.games[0]
    const reserve = match.waiting.find((p) => p !== s.roster[0])!
    const standby = await s.via(s.roster.indexOf(reserve), 'match/' + game)
    await standby.getByRole('button', { name: 'Join standby' }).click()
    await expect(standby.getByRole('button', { name: 'Leave standby' })).toBeVisible()
    await s.act(s.roster.indexOf(match.slots[1]), { type: 'answer', game, yes: false })
    const take = standby.getByRole('button', { name: /Accept by/ })
    await expect(take).toBeVisible()
    await fits(standby)
    await take.click()
    await expect(take).toHaveCount(0)
    await expect.poll(async () => (await s.get()).group.games[0].slots[1]).toEqual(reserve)
    await expect(page.getByRole('heading', { name: 'Four locked' })).toBeVisible()
    expect((await s.get()).group.games[0].waiting).not.toContain(reserve)
  } finally {
    await s.cleanup()
  }
})

test('before four are in, a player can report and block a poster and the organiser can act privately', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 3)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    await s.act(1, { type: 'post', game, text: 'Example report for review' })
    const reporter = await s.via(2, 'chat/' + game)
    await s.via(0, 'admin')
    await reporter.getByRole('button', { name: 'Report message' }).click()
    const report = page.locator('.safety-report')
    await expect(report).toContainText('Mate 2')
    expect((await s.get(1)).group.concerns).toBeUndefined()
    await reporter.locator('.chat-avatar').first().click()
    await reporter.getByText('Safety and reporting', { exact: true }).click()
    const block = reporter.getByRole('switch', { name: /Block this player/ })
    await block.click()
    await expect(block).toBeChecked()
    await reporter.goto(s.paths + 'chat/' + game)
    await expect(reporter.getByLabel('Message', { exact: true })).toBeVisible()
    await expect(reporter.getByText('Example report for review')).toHaveCount(0)
    await report.getByRole('switch', { name: /Pause posting/ }).click()
    await expect(report.getByRole('switch', { name: /Pause posting/ })).toBeChecked()
    await fits(page)
    await report.getByRole('button', { name: 'Mark reviewed' }).click()
    await expect(report).toHaveCount(0)
    await reporter.goto(s.paths + 'settings')
    await reporter.locator('summary').filter({ hasText: 'Delete my profile' }).click()
    const danger = reporter.locator('.danger-zone').filter({ hasText: 'Delete my profile' })
    const remove = danger.getByRole('button', { name: 'Delete my profile' })
    await danger.locator('input').fill('Mate 1')
    await expect(remove).toBeDisabled()
    await danger.locator('input').fill('Mate 2')
    await remove.click()
    await expect
      .poll(async () => (await s.get()).group.players.find((p) => p.id === s.roster[2])?.name)
      .toBe('Former player')
  } finally {
    await s.cleanup()
  }
})
