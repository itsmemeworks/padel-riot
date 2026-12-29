import { expect, test, type Page } from '@playwright/test'
import { parseScore } from '../shared/csv'
import { HOUR } from '../shared/model'
import { it } from './intercepted'
import { playedNight } from './review-night'
import { players, fits } from './match-players'
import { contrast, picture } from './readability'

// Keep each sentence or accessible name separate. “2–1” above a new
// heading “Games” describes two measurements, not a count of one game.
const wrong =
  /\b(?:1|one)[^\S\r\n]+(?:wins|comebacks|matches|calls|draws|sets|games|hours|results|meetings)\b/i
async function wording(page: Page) {
  const copy = await page.evaluate(() =>
    [
      document.body.innerText,
      ...Array.from(
        document.querySelectorAll('[aria-label],[alt]'),
        (e) => e.getAttribute('aria-label') ?? e.getAttribute('alt') ?? '',
      ),
    ].join('\n'),
  )
  expect.soft(copy).not.toMatch(wrong)
}
const season = String(new Date().getUTCFullYear() - 1)
const final = '3-6 6-4 6-2'

test('one win and a comeback read naturally on the pair, player and Wrapped pages', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.act(0, {
      type: 'history',
      rows: [
        {
          booking: { ...s.booking, day: season + '-12-12', minutes: 60 },
          slots: s.roster,
          score: parseScore(final),
        },
      ],
    })
    const [me, mate, rival, other] = s.roster
    await s.via(0, 'player/' + me)
    await expect(page.locator('.player-page')).toBeVisible()
    const people = page.locator('.player-sections button').filter({ hasText: 'People' })
    if (await people.count()) await people.click()
    const top = page.locator('.player-main')
    await expect(top).toBeVisible()
    await top.scrollIntoViewIfNeeded()
    await picture(page, 'partner')
    await wording(page)
    expect.soft(await top.innerText()).toMatch(/1 win from 1/i)
    await page.locator('.connections button').filter({ hasText: 'Other side' }).first().click()
    await expect(top).not.toHaveAttribute('data-opponent', mate)
    await picture(page, 'opponent')
    expect.soft(await top.innerText()).not.toMatch(/Hates seeing/i)
    await wording(page)
    await page.goto(s.paths + 'stats/pair/' + rival + '/' + other)
    await expect(page.locator('.couple')).toBeVisible()
    await picture(page, 'other-pair')
    expect.soft(await page.locator('body').innerText()).not.toMatch(/The two of you/i)
    await wording(page)
    await page.goto(s.paths + 'stats/pair/' + me + '/' + mate)
    await expect(page.locator('.couple')).toBeVisible()
    await expect(page.locator('.q-heading p').filter({ hasText: /1 win/ }).first()).toBeVisible()
    await picture(page, 'our-pair')
    await wording(page)
    await page.goto(s.paths + 'wrapped')
    await page.locator('.play-year').click()
    const dlg = page.locator('dialog.wrap-show')
    await expect(dlg).toBeVisible()
    const frame = dlg.locator('[data-chapter]')
    const chapters = new Set<string>()
    for (let i = 0; i < 16; i++) {
      await expect(dlg.locator('[data-chapter],.wrap-facts').first()).toBeVisible()
      if (await dlg.locator('.wrap-facts').isVisible()) break
      const title = (await frame.getAttribute('data-chapter'))!
      chapters.add(title)
      if (title === 'Power pair') {
        await picture(page, 'pair-headline')
        expect.soft(await frame.innerText()).toMatch(/win as a pair/i)
      }
      if (title === 'Comeback wins') await picture(page, 'comeback')
      await wording(page)
      await page.keyboard.press('ArrowRight')
      await expect(dlg.locator('[data-chapter="' + title + '"]')).toHaveCount(0)
    }
    expect(chapters.has('Power pair')).toBeTruthy()
    expect(chapters.has('Comeback wins')).toBeTruthy()
    await expect(dlg.locator('.wrap-facts')).toBeVisible()
    await picture(page, 'summary')
    await wording(page)
    await fits(page)
  } finally {
    await s.cleanup()
  }
})

test('a draw, a last-set win and the selected league place stay readable in both themes', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    const [me, , rival] = s.roster
    await s.act(0, {
      type: 'history',
      rows: ['6-4 4-6', '4-6 3-6', '4-6 3-6', '4-6 3-6', final].map((score, i) => ({
        booking: { ...s.booking, day: season + '-12-1' + i },
        slots: s.roster,
        score: parseScore(score),
      })),
    })
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await s.via(0, 'stats/rivals/' + me + '/' + rival)
      const draws = page.locator('.q-draws')
      const set = page.locator('.q-innings .q-result-row b[data-won=true]:last-child')
      await expect(draws).toBeVisible()
      await expect(set).toHaveText('6')
      await expect(page.locator('.app').first()).toHaveClass(
        colorScheme === 'light' ? /\bday\b/ : /^(?!.*\bday\b)/,
      )
      await set.scrollIntoViewIfNeeded()
      await picture(page, 'rivals-' + colorScheme)
      await wording(page)
      const values: Record<string, number> = {
        draw: await contrast(draws),
        winningSet: await contrast(set),
      }
      if (page.viewportSize()!.width >= 1024) {
        await page.goto(s.paths + 'player/' + me)
        const place = page.locator('.player-choose [aria-pressed=true] small')
        await expect(place).toHaveText(/^\d+$/)
        await picture(page, 'place-' + colorScheme)
        values.place = await contrast(place)
      }
      console.log(colorScheme, values)
      for (const [key, ratio] of Object.entries(values))
        expect.soft(ratio, key).toBeGreaterThanOrEqual(4.5)
    }
  } finally {
    await s.cleanup()
  }
})

test('one player sees a singular reply count before and after answering', async ({ page, browser }) => {
  const s = await players(browser, page, 1)
  try {
    await s.act(0, { type: 'book', booking: s.booking })
    await s.via(0, 'matches')
    const ticket = page.locator('.night-ticket-row')
    const heading = ticket.locator('.ticket-top .grow strong')
    await expect(heading).toHaveText('0 / 1 reply')
    await picture(page, 'only-reply-waiting')
    await ticket.getByRole('button', { name: 'I can’t', exact: true }).click()
    await expect(heading).toHaveText('1 / 1 reply')
    await page.reload()
    await expect(heading).toHaveText('1 / 1 reply')
    await expect(ticket).toContainText('Can’t play')
    await picture(page, 'only-reply')
  } finally {
    await s.cleanup()
  }
})

it('a drawn Cup opener gives each player one point in the forecast and share', async ({ page }) => {
  const night = await playedNight(page, 4, undefined, true)
  try {
    const { game, four } = night
    const cup = (await night.read()).cup!
    night.h.advance(38 * HOUR)
    await night.visit('match/' + game + '/details')
    const forecast = page.locator('.cup-if')
    await forecast.getByRole('button', { name: 'Draw', exact: true }).click()
    await expect(forecast.getByRole('status')).toHaveText(/· 1 pt\b/)
    await forecast.scrollIntoViewIfNeeded()
    await picture(page, 'one-point-forecast')
    await page.goto('about:blank')
    await night.finish('6-4 4-6')
    const round = (await night.read()).review!.at
    await four[0].act({ type: 'revealResult', game, round })
    await night.visit('cups/' + cup + '/share')
    const medal = page.locator('dialog.medal-moment')
    const poster = page.locator('.league-card img')
    await expect(poster).toHaveJSProperty('naturalWidth', 1080)
    const description = await poster.getAttribute('alt')
    expect(description?.match(/^1\. .+ · 1 pt$/gm)).toHaveLength(4)
    await expect(medal).toHaveCount(0)
    await poster.click({ trial: true })
    await picture(page, 'one-point-table')
    await expect(medal).toHaveCount(0)
    await page.locator('.poster-export').getByRole('button', { name: 'Close', exact: true }).click()
    await expect(poster).toHaveCount(0)
    await expect(medal).toContainText('Badge unlocked')
    await picture(page, 'one-point-badge')
    await medal.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(medal).toHaveCount(0)
  } finally {
    await night.close()
  }
})
