import { expect, test, type Locator, type Page } from '@playwright/test'
import { contrast, lineCounts, picture } from './readability'
import { it } from './intercepted'
import { playedNight } from './review-night'
import { HOUR } from '../shared/model'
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

// The two lines have their own 44 px tap targets. Measure the text separately
// from those targets, including the date and both ampersands.
async function checkDiary(fixtures: Locator) {
  const errors = await fixtures.evaluateAll((rows) => {
    const issues: string[] = []
    for (const row of rows) {
      row.scrollIntoView({ block: 'center', behavior: 'instant' })
      const lines = ['.fixture-pair b', 'small'].map((selector) => {
        const part = row.querySelector(selector)!
        const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT)
        const y: number[] = []
        for (let text = walker.nextNode(); text; text = walker.nextNode()) {
          if (!text.textContent?.trim()) continue
          const range = document.createRange()
          range.selectNodeContents(text)
          for (const rect of range.getClientRects()) {
            if (rect.width) y.push(rect.top + rect.height / 2)
          }
        }
        if (part.querySelectorAll('.person-word').length !== 2 || y.length < 3)
          issues.push('Missing pair in ' + part.textContent)
        if (selector === 'small' && !part.firstChild?.textContent?.match(/\d/))
          issues.push('Missing date before ' + part.textContent)
        if (Math.max(...y) - Math.min(...y) > 2) issues.push('Wrapped ' + part.textContent)
        return y[0]
      })
      if (lines[1] <= lines[0]) issues.push('Missing second line in ' + row.textContent)
      const controls = row.querySelectorAll('.person-word, .season-result')
      if (controls.length !== 5) issues.push('Missing button in ' + row.textContent)
      for (const button of controls) {
        const box = (button.querySelector('.person-hit') ?? button).getBoundingClientRect()
        const left = box.left + (box.width - 44) / 2
        const top = box.top + (box.height - 44) / 2
        pixels: for (let y = 0; y < 44; y++) {
          for (let x = 0; x < 44; x++) {
            const hit = document.elementFromPoint(left + x + 0.5, top + y + 0.5)
            if (hit?.closest('button') !== button) {
              issues.push('Blocked ' + button.textContent + ' at ' + [x, y])
              break pixels
            }
          }
        }
      }
    }
    return issues
  })
  expect.soft(errors).toEqual([])
}

test('The Cup diary keeps completed matches on two lines with settlement inside the match', async ({
  page,
}) => {
  await page.goto('/#demo/cups/start')
  await tap(page, 'Start a Mini Cup').click()
  await tap(page, 'Start it and tell everyone').click()
  for (let i = 0; i < 3; i++) {
    await tap(page, 'Play one round').click()
    await expect(page.locator('.season-board')).toContainText(i + 1 + ' of 8 played')
  }
  const notice = page.locator('.one-message .toast')
  await expect(notice).toHaveText('Demo results updated')
  await notice.click()
  await expect(notice).toHaveCount(0)
  await tap(page, 'All of them').click()
  const fixtures = page.locator('.season-single .season-fixture')
  await expect(fixtures).toHaveCount(3)
  for (const [width, height] of [
    [390, 844],
    [820, 1180],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await picture(page, 'diary-' + width + '-' + colorScheme)
      await checkDiary(fixtures)
      await fits(page)
    }
  }
  await expect.soft(page.locator('.season-single h1')).toHaveText('Three down. Five to go.')
  await expect.soft(tap(page, 'Settle Cup score')).toHaveCount(0)
  await fixtures.first().locator('.season-result').click()
  await expect(tap(page, 'Settle Cup score')).toBeVisible()
  await picture(page, 'settle-in-match')
})
for (const [size, names] of [
  ['short', ['A', 'B', 'C', 'D']],
  ['long', ['Willow', 'WWWWWW', 'Summer', 'Xavier']],
  ['wide', ['WWWWWW', 'WWWWWM', 'WWWWWY', 'WWWWWT']],
] as const) {
  it('an abbreviated player name keeps a separate Cup action, ' + size, async ({ page }, info) => {
    const night = await playedNight(page, 4, undefined, true)
    try {
      for (const [i, courtName] of names.entries()) {
        await night.four[i].act({ type: 'profile', name: 'Player ' + courtName, courtName, alias: '' })
      }
      const cup = (await night.read()).cup!
      night.h.advance(38 * HOUR)
      await night.finish('4-6 6-1 7-5')
      const round = (await night.read()).review!.at
      await night.four[0].act({ type: 'revealResult', game: night.game, round })
      await night.visit('cups/' + cup + '/fixtures')
      const row = page.locator('.season-single .season-fixture')
      await expect(row).toHaveCount(1)
      const people = row.locator('.person-word')
      await expect(people).toHaveText([...names])
      const diary = page.url()
      const score = row.locator('.season-result .night-number')
      await expect(score).toHaveText('4–6 6–1 7–5')
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 })
        await picture(page, 'diary-' + size + '-' + width)
        await expect(score).toBeInViewport({ ratio: 1 })
        expect.soft(await score.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
        await checkDiary(row)
        await fits(page)
      }
      for (const i of [0, 1, 2, 3]) {
        const player = people.nth(i)
        const id = await player.getAttribute('data-form-player')
        if (info.project.use.hasTouch) await player.tap()
        else await player.click()
        await expect(page).toHaveURL((url) => url.hash.endsWith('/player/' + id))
        await page.goBack()
        await expect(page).toHaveURL(diary)
      }
      await row.locator('.season-result').click()
      await expect(page).toHaveURL((url) => url.hash.endsWith('/match/' + night.game))
    } finally {
      await night.close()
    }
  })
}

test('A real Cup booking leads the list with its date, status and players', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.act(0, { type: 'cup', format: 'mini', title: 'Harbour Cup' })
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 4; i++) await s.act(i, { type: 'answer', game, yes: true })
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: false })
    const m = (await s.get()).group.games.find((row) => row.id === game)!
    await s.act(0, { type: 'pair', game, partner: m.slots[1] })
    await s.via(0, 'cups/' + m.cup + '/fixtures')
    const ticket = page.locator('.season-single .season-ticket').first()
    await expect(ticket).toHaveAttribute('data-stage', 'teams')
    await expect(ticket).toContainText('Teams are out')
    await expect(ticket.locator('.avatar')).toHaveCount(4)
    await expect(ticket).toContainText(s.booking.time)
    await picture(page, 'next-night')
    await fits(page)
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 })
      const date = ticket.locator('button.night-number')
      await expect(date).toContainText(s.booking.time)
      await picture(page, 'fixture-date-' + width)
      const result = await date.evaluate((button) => {
        const arrow = button.querySelector('svg')!.getBoundingClientRect()
        const time = document.createRange()
        time.setStart(button, 0)
        time.setEndBefore(button.querySelector('svg')!)
        const label = time.getBoundingClientRect()
        return {
          beside: arrow.left >= label.right - 1 && arrow.top < label.bottom && arrow.bottom > label.top,
          height: button.getBoundingClientRect().height,
        }
      })
      console.log('Fixture time', width, result)
      expect.soft(result.beside).toBe(true)
      expect.soft(result.height).toBeGreaterThanOrEqual(44)
      await fits(page)
    }
    await ticket.locator('button.night-number').click()
    await expect(page).toHaveURL(new RegExp('/match/' + game + '$'))
  } finally {
    await s.cleanup()
  }
})

test('The Cup booking actions keep a long word together on a narrow screen', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.act(0, { type: 'cup', format: 'mini', title: 'Harbour Cup' })
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 4; i++) await s.act(i, { type: 'answer', game, yes: true })
    const locked = await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: false })
    const cup = locked.board!.group.games.find((m) => m.id === game)!.cup
    await s.act(3, { type: 'answer', game, yes: false })
    const url = new URL(s.paths + 'cups/' + cup + '/fixtures')
    url.searchParams.set('lang', 'de')
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto(url.href)
    const ticket = page.locator('.season-ticket')
    await expect(ticket.locator('.season-status')).toHaveText('Ein Platz frei')
    for (const size of [100, 200]) {
      await page.evaluate((n) => (document.documentElement.style.fontSize = n + '%'), size)
      for (const name of ['Verschieben', 'Absagen']) {
        const button = ticket.getByRole('button', { name, exact: true })
        const lines = await lineCounts(button, [name])
        console.log('Fixture action', size, name, lines[0])
        expect.soft(lines).toEqual([1])
        await button.scrollIntoViewIfNeeded()
        await expect(button).toBeInViewport({ ratio: 1 })
      }
      await fits(page)
      await picture(page, 'ticket-actions-' + size)
    }
  } finally {
    await s.cleanup()
  }
})

it('the organiser remains visible on both Cup fixture backgrounds', async ({ page }) => {
  const n = await playedNight(page, 4, undefined, true)
  try {
    n.h.advance(38 * HOUR)
    const m = await n.read()
    await n.visit('cups/' + m.cup + '/fixtures', n.members[0])
    const ticket = page.locator('.season-ticket')
    const shield = ticket.getByRole('img', { name: 'Organiser' }).locator('svg')
    for (const stage of ['teams', 'agree']) {
      if (stage === 'agree') {
        await n.post()
        await page.reload()
      }
      await expect(ticket).toHaveAttribute('data-stage', stage)
      await expect(shield).toBeVisible()
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        await expect(page.locator('html')).toHaveAttribute(
          'data-theme',
          colorScheme === 'dark' ? 'night' : 'day',
        )
        const mark = await contrast(shield)
        console.log(stage, colorScheme, 'shield', mark.toFixed(2))
        expect.soft(mark).toBeGreaterThanOrEqual(3)
        await picture(page, stage + '-role-' + colorScheme)
      }
    }
  } finally {
    await n.close()
  }
})
