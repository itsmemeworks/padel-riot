import { expect, test, type Page } from '@playwright/test'
import { players, fits } from './match-players'
const tap = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const ticket =
  'Your booking is confirmed. Padel, Tuesday 12 January 2038 at 19:00 for 90 min. Riverside Padel, Court 3. Players: Maya, Finn, +2'
async function paste(page: Page, s: string) {
  await page.evaluate((text) => {
    const ev = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(ev, 'clipboardData', { value: { getData: () => text } })
    document.body.dispatchEvent(ev)
  }, s)
}
test('one paste fills a real ticket. The ink, end time and court agree. A second booking catches the same court', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.via(0, 'book')
    await expect(page.getByRole('heading', { name: 'Got a court?' })).toBeVisible()
    await paste(page, ticket)
    await expect(page.locator('.ticket-message mark')).toHaveText([
      'Tuesday 12 January 2038',
      '19:00',
      '90 min',
      'Riverside Padel',
      'Court 3',
    ])
    await expect(page.locator('.ticket-message s')).toContainText('Players: Maya')
    await expect(page.locator('.ticket-stub')).toContainText('20:30')
    await fits(page)
    await tap(page, 'Tell everyone').click()
    await expect(tap(page, 'See the match')).toBeVisible()
    const g = await s.get()
    expect(g.group.games).toHaveLength(1)
    const [m] = g.group.games
    expect(m).toMatchObject({
      day: '2038-01-12',
      time: '19:00',
      venue: 'Riverside Padel',
      court: 'Court 3',
      minutes: 90,
      answers: {},
      slots: [],
    })
    expect(JSON.stringify(m)).not.toContain('Players:')
    await tap(page, 'See the match').click()
    await expect(page).toHaveURL(s.paths + 'match/' + m.id)
    await s.via(0, 'book')
    await paste(page, ticket)
    await expect(page.locator('.booking-page')).toContainText('beat you to it')
    await expect(tap(page, 'Tell everyone')).toHaveCount(0)
    await tap(page, 'Mine’s a different court').click()
    await page.locator('.when-place').getByRole('button', { name: '4', exact: true }).click()
    await expect(tap(page, 'Tell everyone')).toBeEnabled()
    expect((await s.get()).group.games).toHaveLength(1)
  } finally {
    await s.cleanup()
  }
})
test('dismissed clipboard, weekday mismatch, draft exit, bare link and private fragments', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.via(0, 'book')
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined })
    })
    await tap(page, 'Paste the message').click()
    const input = page.getByLabel('Playtomic share')
    await expect(input).toBeFocused()
    await input.fill(ticket.replace('Tuesday', 'Wednesday'))
    await tap(page, 'Use details').click()
    await expect(page.getByRole('heading', { name: 'Tuesday or Wednesday?' })).toBeVisible()
    await expect(tap(page, 'Tell everyone')).toHaveCount(0)
    await page.getByRole('button', { name: /Wednesday 13/ }).click()
    await expect(
      page.locator(
        '.when-parts button[data-hit][aria-pressed=true], .when-parts .date-strip button[aria-pressed=true]',
      ),
    ).toHaveAccessibleName(/13 January/)
    await page.locator('.ask-cap button').first().click()
    await expect(page.getByRole('alertdialog')).toContainText('Leave without adding it?')
    await tap(page, 'Stay here').click()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    const link = 'https://app.playtomic.com/t/example'
    await paste(page, link)
    await expect(page.getByRole('heading', { name: 'That’s only a link.' })).toBeVisible()
    await expect(page.locator('.attached-link')).toContainText('playtomic.com')
    await expect(tap(page, 'Tell everyone')).toBeDisabled()
    await tap(page, 'Remove the link').click()
    await expect(page.locator('.attached-link')).toHaveCount(0)
    await fits(page)
    expect((await s.get()).group.games).toHaveLength(0)
  } finally {
    await s.cleanup()
  }
})
test('one local calendar event, a refusal for many and a date correction in place', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.via(0, 'book')
    const event =
      'BEGIN:VEVENT\r\nDTSTART:20380912T183000Z\r\nDTEND:20380912T200000Z\r\nLOCATION:Riverside Padel\r\nEND:VEVENT\r\n'
    const file = (count: number) =>
      page.locator('input[accept*=".ics"]').setInputFiles({
        name: 'fiction.ics',
        mimeType: 'text/calendar',
        buffer: Buffer.from('BEGIN:VCALENDAR\r\n' + event.repeat(count) + 'END:VCALENDAR'),
      })
    await file(2)
    await expect(page.locator('.booking-page h1')).toHaveText('That’s a whole calendar.')
    await expect(page.locator('.ticket-ways')).toContainText('2 events')
    await expect(tap(page, 'Choose another file')).toBeVisible()
    await expect(page.locator('.booking-page [role=alert]')).toContainText(/(?:event|booking)/i)
    expect((await s.get()).group.games).toHaveLength(0)
    await file(1)
    await expect(page.locator('.booking-page h1')).toHaveText('One booking. Look right?')
    await page.locator('.ticket-stub [data-ink=day]').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const hour = dialog.locator('.big-clock')
    expect(
      await hour.evaluate((el) => {
        const [earlier, later] = el.querySelectorAll('button')
        const a = earlier.getBoundingClientRect()
        const b = later.getBoundingClientRect()
        const clock = el.querySelector('input')!.getBoundingClientRect()
        return Math.abs(a.top - b.top) < 2 && clock.width > 96 && el.scrollWidth <= el.clientWidth + 1
      }),
    ).toBe(true)
    await dialog.getByRole('button', { name: 'Half an hour later' }).click()
    await dialog.getByRole('button', { name: /Use .*20:00/ }).click()
    await expect(page.locator('.ticket-stub')).toContainText('20:00')
    await expect(page.locator('.ticket-stub')).toContainText('21:30')
    await fits(page)
  } finally {
    await s.cleanup()
  }
})

test('a ticket stays open through a date sheet and both kinds of Back until discarded', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.via(0, 'matches')
    await page.evaluate(() => {
      history.pushState(history.state, '', location.hash.replace(/matches$/, 'book'))
      window.dispatchEvent(new Event('riot:visit'))
    })
    await expect(page.locator('.book-ticket')).toBeVisible()
    await paste(page, ticket)
    await page.locator('.ticket-stub [data-ink=day]').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await page.locator('.ask-cap button').first().click()
    await expect(page.getByRole('alertdialog')).toContainText('Leave without adding it?')
    await tap(page, 'Stay here').click()
    await expect(page).toHaveURL(s.paths + 'book')
    await expect(page.locator('.ticket-message')).toContainText('Riverside')
    await page.evaluate(() => {
      history.back()
    })
    await expect(page.getByRole('alertdialog')).toBeVisible()
    await tap(page, 'Leave').click()
    await expect(page).toHaveURL(s.paths + 'matches')
    await expect(page.locator('.book-ticket')).toHaveCount(0)
    expect((await s.get()).group.games).toHaveLength(0)
  } finally {
    await s.cleanup()
  }
})

test('drop on the heading, recover from an oversized calendar and handle the clocks both ways', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.via(0, 'book')
    await expect(page.locator('.ticket-drop')).toBeVisible()
    await page.locator('.ticket-intro h1').evaluate((el) => {
      const dataTransfer = new DataTransfer()
      dataTransfer.items.add(new File(['a'.repeat(250001)], 'too-many.ics', { type: 'text/calendar' }))
      el.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }))
    })
    await expect(page.locator('.booking-page h1')).toHaveText('That file’s too big.')
    await page.getByRole('button', { name: /^Type it in/ }).click()
    await paste(page, 'Padel, Sunday 28 March 2038 at 01:30 for 90 min. Riverside Padel, Court 3.')
    await expect(page.locator('.booking-page')).toContainText(
      'The clocks go straight from 01:00 to 02:00.',
    )
    await page.getByRole('button', { name: /Just after the clocks change/ }).click()
    await expect(page.locator('.ticket-stub')).toContainText('02:00')
    await paste(page, 'Padel, Sunday 31 October 2038 at 01:30 for 90 min. Riverside Padel, Court 3.')
    await expect(page.locator('.booking-page')).toContainText('01:30 happens twice that night.')
    await page.getByRole('button', { name: /The second one/ }).click()
    await page.getByLabel('I’ve checked the date and time').check()
    await tap(page, 'Tell everyone').click()
    await expect(tap(page, 'See the match')).toBeVisible()
    expect((await s.get()).group.games[0]).toMatchObject({
      time: '01:30',
      later: true,
      starts: Date.parse('2038-10-31T01:30:00Z'),
    })
  } finally {
    await s.cleanup()
  }
})

test('a club from the message wins and a guessed place needs its own confirmation', async ({
  page,
  browser,
}, info) => {
  const s = await players(browser, page, 4)
  try {
    await s.via(0, 'book')
    await expect(page.locator('.ticket-intro')).toBeVisible()
    await paste(
      page,
      'Your booking at Orchard Padel is confirmed. Date: Tuesday 12 January 2038, 19:00 to 20:30. Court 3.',
    )
    const place = page.locator('.ticket-stub [data-ink=venue]')
    await expect(place).toBeVisible()
    await page.screenshot({ path: info.outputPath('named-venue.png') })
    expect.soft(await place.innerText()).toContain('Orchard Padel')
    await paste(page, 'Padel, Tuesday 12 January 2038 at 19:00 for 90 min. Court 3.')
    await expect(place).toContainText('Harbour')
    await page.screenshot({ path: info.outputPath('guessed-venue.png') })
    await expect(place).toContainText('Our guess')
    const tell = tap(page, 'Tell everyone')
    await expect(tell).toHaveCount(0)
    await tap(page, 'Somewhere else').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(tell).toHaveCount(0)
    expect((await s.get()).group.games).toHaveLength(0)
    await tap(page, 'Yes, Harbour').click()
    await expect(tell).toBeDisabled()
    await page.getByRole('checkbox', { name: 'I’ve checked the date and time' }).check()
    await expect(tell).toBeEnabled()
    await paste(page, 'Padel, Tuesday 12 January 2038 at 19:00 for 90 min. Court 3.')
    await expect(tell).toHaveCount(0)
    await tap(page, 'Yes, Harbour').click()
    await page.getByRole('checkbox', { name: 'I’ve checked the date and time' }).check()
    await tell.click()
    await expect(tap(page, 'See the match')).toBeVisible()
    expect((await s.get()).group.games[0].venue).toBe('Harbour')
  } finally {
    await s.cleanup()
  }
})
