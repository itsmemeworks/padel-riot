import { expect, test } from '@playwright/test'
import { players, fits } from './match-players'
import { version } from '../shared/release'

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
    // A name opens form. The separate choice stays selected on return and is never locked by this tap.
    await page.getByRole('button', { name: 'Choose pairs', exact: true }).click()
    const option = page.locator('.pair-choice:visible').nth(1)
    await option.locator('.match-target').click()
    await expect(option.locator('.match-target')).toHaveAttribute('aria-pressed', 'true')
    await option.locator('b .person-link').first().click()
    await expect(page.locator('.player-title')).toBeVisible()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(option.locator('.match-target')).toHaveAttribute('aria-pressed', 'true')
    expect((await s.get()).group.games.find((m) => m.id === game)!.paired).toBeFalsy()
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
    await visitor
      .getByRole('alertdialog', { name: 'Give up my place' })
      .getByRole('button', { name: 'Give up my place', exact: true })
      .click()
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
    await reporter
      .getByRole('alertdialog', { name: 'Report message' })
      .getByRole('button', { name: 'Report message', exact: true })
      .click()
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
    await page
      .getByRole('alertdialog', { name: 'Pause posting' })
      .getByRole('button', { name: 'Pause posting', exact: true })
      .click()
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
    await reporter
      .getByRole('alertdialog', { name: 'Delete my profile' })
      .getByRole('button', { name: 'Delete my profile', exact: true })
      .click()
    await expect
      .poll(async () => (await s.get()).group.players.find((p) => p.id === s.roster[2])?.name)
      .toBe('Former player')
  } finally {
    await s.cleanup()
  }
})

test('a two-player booking explains disabled chat, then opens it for both without any RSVPs', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 2)
  try {
    const { settings, name } = (await s.get()).group
    await s.act(0, { type: 'prefs', name, settings: { ...settings, chat: false } })
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    const guest = await s.via(1, 'match/' + game)
    await expect(guest.locator('meta[name="padel-riot-version"]')).toHaveAttribute('content', version)
    const turnOn = 'Enable chat for all matches'
    await expect(guest.locator('.chat-off')).toContainText('Maya can turn it on')
    await expect(guest.getByRole('button', { name: turnOn })).toHaveCount(0)
    await guest.getByRole('button', { name: 'Chat', exact: true }).click()
    await expect(guest).toHaveURL(s.paths + 'chat/' + game)
    await expect(guest.getByLabel('Message', { exact: true })).toHaveCount(0)
    await fits(guest)
    await s.via(0, 'match/' + game)
    await page.getByRole('button', { name: turnOn }).click()
    await expect(page.locator('.conversation')).toContainText('Match chat')
    await page.getByRole('button', { name: 'Chat', exact: true }).click()
    const message = guest.getByLabel('Message', { exact: true })
    await expect(message).toBeVisible({ timeout: 18000 })
    await message.fill('Can we find two more?')
    await guest.getByRole('button', { name: 'Send message' }).click()
    await expect(page.locator('.bubble')).toHaveText('Can we find two more?', { timeout: 18000 })
    await page.getByLabel('Message', { exact: true }).fill('I’ll ask.')
    await page.getByRole('button', { name: 'Send message' }).click()
    await expect(guest.locator('.bubble').last()).toHaveText('I’ll ask.', { timeout: 18000 })
    const latest = (await s.get()).group
    expect(latest.settings).toEqual({ ...settings, chat: true })
    expect(latest.games[0].slots).toEqual([])
    expect(latest.games[0].answers).toEqual({})
    await guest.goto(s.paths + 'match/' + game)
    await expect(guest.locator('.conversation .flag')).toHaveText('2')
    await guest.goto(s.paths)
    await expect(guest.locator('.hero-card')).toBeVisible()
    await expect(guest.locator('.app-section > .pending')).toBeVisible()
    const space = await guest.evaluate(() => {
      const hint = document.querySelector('.app-section > .pending')!.getBoundingClientRect()
      const hero = document.querySelector('.hero-card')!.getBoundingClientRect()
      return hero.top - hint.bottom
    })
    expect(space).toBeGreaterThanOrEqual(13)
    await fits(guest)
    await guest.locator('.hero-card').getByRole('button', { name: /Chat/ }).click()
    await expect(guest.locator('.bubble')).toHaveCount(2)
    if (test.info().config.metadata.workerFixture === 'cloud') {
      await guest.goto(s.paths + 'settings')
      const beta = guest.locator('.options > a[href="/about.html"]')
      await expect(beta).toHaveText('About the beta')
      await expect(beta.locator('svg')).toBeVisible()
      const columns = await guest
        .locator('.options > a > svg:first-child')
        .evaluateAll((svg) => svg.map((el) => Math.round(el.getBoundingClientRect().left)))
      expect(columns.length).toBeGreaterThanOrEqual(3)
      expect(new Set(columns).size).toBe(1)
    }
  } finally {
    await s.cleanup()
  }
})

test('separate bookings at one time keep distinct court pages and guard both court names', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 8)
  try {
    const first = await s.act(0, { type: 'book', booking: s.booking })
    await s.via(0, 'book')
    await page.locator('.booking-page input[type=date]').fill(s.booking.day)
    await page.locator('.booking-page input[type=time]').fill(s.booking.time)
    await page.getByPlaceholder('Club name').fill(s.booking.venue)
    const court = page.getByPlaceholder('Court 2', { exact: true })
    const book = page.getByRole('button', { name: 'Add match & ask the squad' })
    await court.fill('WEST')
    await expect(book).toBeDisabled()
    await court.fill('East')
    await expect(book).toBeEnabled()
    const both = page.getByRole('switch', { name: /Two courts/ })
    await both.click()
    await page.getByLabel('Second court', { exact: true }).fill('West')
    await expect(book).toBeDisabled()
    await both.click()
    await fits(page)
    await book.click()
    await expect.poll(async () => (await s.get()).group.games.length).toBe(2)
    const g = (await s.get()).group
    const east = g.games.find((m) => m.court === 'East')!
    expect(east.starts).toBe(g.games.find((m) => m.id === first.game)!.starts)
    expect(east.session).toBeUndefined()
    await expect(page).toHaveURL(s.paths + 'match/' + east.id)
    await expect(page.getByText(/Harbour · East/).first()).toBeVisible()
    await page.goto(s.paths + 'match/' + first.game)
    await expect(page.getByText(/Harbour · West/).first()).toBeVisible()
  } finally {
    await s.cleanup()
  }
})
