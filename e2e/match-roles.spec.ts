import { expect, test, type Page } from '@playwright/test'
import { players, fits } from './match-players'
import { version } from '../shared/release'

const tap = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function start(p: Page, booking: { day: string; time: string; venue: string }) {
  await p.getByRole('button', { name: /^Type it in/ }).click()
  const when = p.locator('.when-parts')
  await expect(when).toBeVisible()
  const d = new Date(booking.day + 'T12:00Z').toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
  const day = when.getByRole('button', { name: d, exact: true })
  if (!(await day.isVisible()) && (await when.locator('[data-hit]').count()))
    await when.getByRole('button', { name: 'Next', exact: true }).click()
  await day.click()
  await when.getByLabel('Start time', { exact: true }).fill(booking.time)
  await expect(when.getByRole('button', { name: booking.venue, exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await when.getByRole('button', { name: 'Other', exact: true }).click()
  return when.getByLabel('Court', { exact: true })
}

test('one booking opens two distinct courts and the player can leave from the other page', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 9)
  try {
    await s.via(0, 'book')
    const court = await start(page, s.booking)
    await court.fill('West')
    await page.getByLabel('Two courts', { exact: true }).click()
    const other = page.getByLabel('Second court', { exact: true })
    await other.fill('WEST')
    const book = tap(page, 'Tell everyone')
    await expect(book).toBeDisabled()
    await other.fill('East')
    await fits(page)
    await book.click()
    await tap(page, 'See the match').click()
    await expect(page).toHaveURL(/\/match\//)
    const game = (await s.get()).group.games[0].id
    for (let i = 0; i < 9; i++) await s.act(i, { type: 'answer', game, yes: true })
    // Eight replies already enable locking. Wait for the organiser to see the
    // ninth too. A late change correctly invalidates the eight-player draw.
    await expect(page.locator('.match-count')).toContainText('9 in, 0 out, 0 quiet', { timeout: 18000 })
    await tap(page, 'Pick who sits out').click()
    await tap(page, 'Fill both courts').click()
    await tap(page, 'Close draw').click()
    await expect(page.getByRole('button', { name: /View match · East/ })).toBeVisible()
    const west = (await s.get()).group.games.find((m) => m.id === game)!
    const east = (await s.get()).group.games.find((m) => m.id === west.session?.other)!
    expect(new Set([...west.slots, ...east.slots]).size).toBe(8)
    // The reveal covers the other court too. Viewing form must never commit a pair.
    await page.locator('.match-roll [data-form-player]').nth(1).click()
    await expect(page.locator('.pass-card h1')).toBeVisible()
    await tap(page, 'Back').click()
    await tap(page, 'Sort the teams').click()
    await tap(page, 'You pick').click()
    const option = page.locator('.pair-item').nth(1)
    await option.click()
    await expect(option).toHaveAttribute('aria-pressed', 'true')
    await tap(page, 'Back').click()
    expect((await s.get()).group.games.find((m) => m.id === game)!.paired).toBeFalsy()
    await tap(page, 'Sort the teams').click()
    await tap(page, 'Draw the teams').click()
    await tap(page, 'Draw them').click()
    await page.locator('dialog.stage-draw').getByRole('button', { name: 'Close draw' }).click()
    await expect(tap(page, 'Sort the teams')).toHaveCount(0)
    await expect
      .poll(async () => (await s.get()).group.games.find((m) => m.id === game)!.paired)
      .toBe(true)
    await fits(page)
    await page.getByRole('button', { name: /View match · East/ }).click()
    await expect(page).toHaveURL(s.paths + 'match/' + east.id)
    const player = east.slots.find((id) => id !== s.roster[0])!
    const visitor = await s.via(s.roster.indexOf(player), 'match/' + game)
    await tap(visitor, 'Just tell me').or(tap(visitor, 'Can’t')).first().waitFor()
    if (await tap(visitor, 'Just tell me').isVisible()) await tap(visitor, 'Just tell me').click()
    await tap(visitor, 'More').click()
    await tap(visitor, 'Give up my place').click()
    const leaving = visitor.getByRole('alertdialog', { name: 'Give it up' })
    const first = (await s.get()).group.players.find((p) => p.id === west.waiting[0])!
    await expect(leaving).toContainText((first.courtName ?? first.name) + ' is first reserve')
    await leaving.getByRole('button', { name: 'Stay in' }).click()
    expect((await s.get()).group.games.find((m) => m.id === east.id)!.slots).toContain(player)
    if (!(await tap(visitor, 'Can’t').first().isVisible())) await tap(visitor, 'Details').click()
    await tap(visitor, 'Can’t').first().click()
    await leaving.getByRole('button', { name: 'Give it up', exact: true }).click()
    await expect(tap(visitor, 'Can’t').first()).toHaveAttribute('aria-pressed', 'true')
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
    await tap(page, 'Pick who sits out').click()
    await page.getByRole('button', { name: /If someone drops out/ }).click()
    const rules = page.getByRole('dialog', { name: 'If someone drops out', exact: true })
    await rules.getByRole('radio', { name: /Ask the reserves/ }).click()
    await tap(page, '30 min before').click()
    await tap(page, 'Keep these').click()
    await tap(page, 'Lock four, rest 2').click()
    await tap(page, 'Close draw').click()
    await expect(tap(page, 'Sort the teams')).toBeVisible()
    const match = (await s.get()).group.games[0]
    const reserve = match.waiting.find((p) => p !== s.roster[0])!
    const standby = await s.via(s.roster.indexOf(reserve), 'match/' + game)
    await tap(standby, 'Just tell me').click()
    await tap(standby, 'Want to be on call?').click()
    await expect(standby).toHaveURL(/\/reserve$/)
    await tap(standby, 'Put me on call').click()
    await expect(standby.getByRole('button', { name: 'Take me off call' })).toBeVisible()
    await s.act(s.roster.indexOf(match.slots[1]), { type: 'answer', game, yes: false })
    const take = tap(standby, 'I’ll play')
    await expect(standby.getByRole('timer')).toHaveText(/^\d+:\d\d$/)
    await expect(standby.getByRole('heading', { name: /[Ww]ant in\?|Sleep on it/ })).toBeVisible()
    await expect(page.getByRole('timer')).toHaveCount(0)
    await expect(take).toBeVisible()
    await fits(standby)
    await take.click()
    await expect(take).toHaveCount(0)
    await expect.poll(async () => (await s.get()).group.games[0].slots[1]).toEqual(reserve)
    await expect(tap(page, 'Sort the teams')).toBeVisible()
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
    await s.via(0, 'admin/reports')
    await reporter.locator('.post-content').click()
    await reporter.getByRole('button', { name: /Report it.*Privately/ }).click()
    const ask = reporter.getByRole('alertdialog')
    await expect(ask).toContainText('Report this message?')
    await expect(ask).toContainText('won’t be told')
    await ask.getByRole('button', { name: 'Leave it' }).click()
    await expect(ask).toHaveCount(0)
    await reporter.locator('.post-content').click()
    await reporter.getByRole('button', { name: /Report it.*Privately/ }).click()
    await ask.getByRole('button', { name: 'Report it' }).click()
    const report = page.locator('.report-card')
    await expect(report).toContainText('Mate 2')
    expect((await s.get(1)).group.concerns).toBeUndefined()
    await expect(reporter.locator('.safety-centre')).toContainText('Report sent')
    await reporter.getByText('Block Finn too', { exact: true }).click()
    await reporter.getByRole('alertdialog').getByRole('button', { name: 'Block Finn?' }).click()
    await expect(reporter.getByText('Unblock Finn', { exact: true })).toBeVisible()
    await expect(reporter.getByText('Example report for review')).toHaveCount(0)
    await reporter.goto(s.paths + 'chat/' + game)
    await expect(reporter.getByLabel('Message', { exact: true })).toBeVisible()
    await expect(reporter.getByText('Example report for review')).toHaveCount(0)
    await report.getByRole('button', { name: /Pause posting/ }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Pause posting', exact: true })
      .click()
    await expect(report.getByText('Let Finn post', { exact: true })).toBeVisible()
    expect((await s.get()).group.players.find((p) => p.id === s.roster[1])?.limited).toBe(true)
    await fits(page)
    await report.getByRole('button', { name: 'Mark as looked at' }).click()
    await expect(report).toHaveCount(0)
    await reporter.goto(s.paths + 'account/delete')
    const confirm = reporter.getByLabel('Type your name to confirm: Mate 2')
    const remove = reporter.getByRole('button', { name: 'Delete my profile' })
    await confirm.fill('Mate 1')
    await expect(remove).toBeDisabled()
    await confirm.fill('Mate 2')
    await remove.click()
    await reporter
      .getByRole('alertdialog')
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
    await expect(page.locator('.chat-off')).toHaveCount(0)
    await expect(page.locator('.room-thread, .chat-peek').first()).toBeVisible()
    if (await page.locator('.match-tabs').count()) await tap(page, 'Chat').click()
    else await expect(page.locator('.room-title')).toContainText('chat')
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
    // The last author has nothing unread. Both lines remain accessible in the split chat or the preview.
    await expect(guest.locator('.room-thread,.chat-peek').first()).toContainText('I’ll ask.')
    expect(latest.games[0].messages).toHaveLength(2)
    await guest.goto(s.paths)
    await expect(guest.locator('.first-scene')).toBeVisible()
    await expect(guest.locator('.first-side')).toBeVisible()
    const space = await guest.evaluate(() => {
      const next = document.querySelector('.first-side')!.getBoundingClientRect()
      const main = document.querySelector('.first-main')!.getBoundingClientRect()
      return Math.max(next.left - main.right, next.top - main.bottom)
    })
    expect(space).toBeGreaterThanOrEqual(13)
    await fits(guest)
    await tap(guest, 'Start the arguing').click()
    await expect(guest.locator('.bubble')).toHaveCount(2)
    if (test.info().config.metadata.workerFixture === 'cloud') {
      await guest.goto(s.paths + 'settings')
      await tap(guest, 'About Padel Riot').click()
      const guide = guest.getByRole('link', { name: 'About Cloud' })
      await expect(guide).toHaveAttribute('href', '/about.html')
      await expect(guide.locator('.setting-icon svg')).toBeVisible()
      const links = guest.locator('.settings-block').filter({ has: guide }).getByRole('link')
      const icons = links.locator('.setting-icon svg')
      await expect(links).toHaveCount(3)
      await expect(icons).toHaveCount(3)
      const columns = await icons.evaluateAll((items) =>
        items.map((el) => Math.round(el.getBoundingClientRect().left)),
      )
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
    const court = await start(page, s.booking)
    const book = tap(page, 'Tell everyone')
    await court.fill('WEST')
    await expect(tap(page, 'Mine’s a different court')).toBeVisible()
    await expect(book).toHaveCount(0)
    await court.fill('East')
    await expect(book).toBeEnabled()
    const both = page.getByLabel('Two courts', { exact: true })
    await both.click()
    await page.getByLabel('Second court', { exact: true }).fill('West')
    await expect(tap(page, 'Mine’s a different court')).toBeVisible()
    await expect(book).toHaveCount(0)
    await both.click()
    await fits(page)
    await book.click()
    await tap(page, 'See the match').click()
    await expect.poll(async () => (await s.get()).group.games.length).toBe(2)
    const g = (await s.get()).group
    const east = g.games.find((m) => m.court === 'East')!
    expect(east.starts).toBe(g.games.find((m) => m.id === first.game)!.starts)
    expect(east.session).toBeUndefined()
    await expect(page).toHaveURL(s.paths + 'match/' + east.id)
    await expect(page.getByText(/Harbour, East/).first()).toBeVisible()
    await page.goto(s.paths + 'match/' + first.game)
    await expect(page.getByText(/Harbour, West/).first()).toBeVisible()
  } finally {
    await s.cleanup()
  }
})
