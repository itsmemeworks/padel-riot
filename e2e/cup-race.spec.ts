import { test, expect, type Page } from '@playwright/test'
import { languages } from '../src/language'
async function fit(page: Page, selector: string) {
  const issues = await page.evaluate(async (selector) => {
    await document.fonts.ready
    return [...document.querySelectorAll('html,' + selector)]
      .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2)
      .map((e) => e.tagName + '.' + e.className)
  }, selector)
  expect(issues).toEqual([])
}

test('choose a final result on the website and see three different champions, including one on the bench', async ({
  page,
}) => {
  await page.goto('/#cup')
  const final = page.locator('.last-round')
  await final.scrollIntoViewIfNeeded()
  await expect(final.locator('.last-teams')).not.toContainText('Liv')
  for (const [label, name] of [
    ['A wins', 'Zoe · 9 pts'],
    ['Draw', 'Liv · 7 pts'],
    ['B wins', 'Finn · 9 pts'],
  ]) {
    await final.getByRole('button', { name: label, exact: true }).click()
    await expect(final.getByRole('status')).toContainText(name)
    await expect(page.locator('.trophy-poster b')).toContainText(name)
  }
  await fit(page, '.last-round,.last-buttons,.last-buttons button,.last-winner')
  await page.locator('#cup .match-demo').click()
  await expect(page.locator('.cup-preview')).toBeVisible()
})

test('test an outcome without saving, play a Cup to its last match, then replay and inspect every award', async ({
  page,
}) => {
  await page.goto('/#demo/cups')
  const cup = page.locator('.cup-page')
  await page.getByRole('button', { name: 'Start Mini Cup' }).click()
  await expect(cup.locator('.cup-banner')).toContainText('0 of 8 matches')
  const forecast = cup.locator('.cup-if')
  await expect(forecast).toContainText('Example teams')
  await expect(forecast.locator('.if-board')).toContainText('3 pts')
  await forecast.getByRole('button', { name: 'Draw', exact: true }).click()
  await expect(forecast.locator('.if-board')).toContainText('1 pt')
  await forecast.getByRole('button', { name: 'B wins' }).click()
  await expect(forecast.locator('.if-board')).toContainText('4–6 4–6')
  await expect(cup.locator('.cup-banner')).toContainText('0 of 8 matches')
  await cup.locator('.race-more').click()
  await expect(cup.locator('.race-line:not(.key)')).toHaveCount(8)
  for (let i = 1; i < 8; i++) {
    await cup.getByRole('button', { name: 'Play one round' }).click()
    await expect(cup.locator('.cup-banner')).toContainText(i + ' of 8 matches')
  }
  await expect(forecast).toContainText('Projected champions')
  await cup.getByRole('button', { name: 'Finish season' }).click()
  await expect(forecast).toHaveCount(0)
  const standings = cup.locator('.cup-board')
  await standings.getByText('Tie-breaks', { exact: true }).click()
  await expect(standings).toContainText('Games ±')
  await expect(standings.locator('button.rank-row')).toHaveCount(8)
  await standings.getByText('Results', { exact: true }).click()
  await expect(standings).not.toContainText('Games ±')
  const ceremony = cup.locator('.ceremony')
  await expect(ceremony.locator('.award-page h3')).toContainText(/champion/i)
  const leader = await ceremony.locator('.award-page .player-label').first().textContent()
  await expect(cup.locator('.cup-banner')).toContainText(leader!)
  await ceremony.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(ceremony.locator('.ceremony-keys')).toContainText('2/')
  await ceremony.getByRole('button', { name: /Play/ }).click()
  await expect(ceremony.getByRole('button', { name: /Pause/ })).toBeVisible()
  await ceremony.getByRole('button', { name: /Pause/ }).click()
  await ceremony.getByRole('button', { name: 'View all' }).click()
  expect(await ceremony.locator('.award-list .award-badge').count()).toBeGreaterThanOrEqual(4)
  await ceremony.locator('.award-list .award-badge').last().click()
  await expect(ceremony.locator('.award-page')).toContainText('Wooden spoon')
  await expect(ceremony.getByRole('button', { name: /Replay/ })).toBeEnabled()
  await ceremony.locator('.award-page .person-link').first().click()
  await expect(page).toHaveURL(/\/player\//)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(cup.locator('.cup-banner')).toContainText('8 of 8 matches')
  await expect(page.locator('button button')).toHaveCount(0)
})

test('title projections and awards fit at 320px in every language without forced animation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/cups')
  await page.getByRole('button', { name: 'Start Mini Cup' }).click()
  const selector =
    '.cup-if,.cup-if button,.if-board,.if-top,.race-line,.ceremony,.ceremony-keys,.award-page,.award-list,.award-list>div,.my-calls,.call-line,.predictions-table,.numbers-row,.my-calls .metrics,.cup-board,.cup-board .rank-row,.cup-board .seg'

  for (const phase of ['preview', 'awards']) {
    if (phase === 'awards') {
      await page.locator('.language-control select').first().selectOption('en')
      await page.getByRole('button', { name: 'Finish season' }).click()
      await page.locator('.ceremony .race-more').click()
      await expect(page.locator('.ceremony .burst')).toHaveCount(0)
    }
    for (const lang of Object.keys(languages)) {
      await page.locator('.language-control select').first().selectOption(lang)
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang + '(-|$)', 'i'))
      await fit(page, selector)
      const tabs = page.locator('.cup-board .seg button')
      await tabs.nth(1).click()
      await fit(page, selector)
      await tabs.first().click()
      await expect(page.locator(phase === 'preview' ? '.if-board' : '.award-page')).toHaveCSS(
        'animation-name',
        'none',
      )
    }
  }
})

test('review picks, open a result and switch back to an earlier Cup without changing the active season', async ({
  page,
}) => {
  await page.goto('/#demo/stats/picks')
  const calls = page.locator('.my-calls')
  await expect(calls).toContainText('Best run')
  await expect(calls.locator('button.call-line')).toHaveCount(4)
  await calls.getByRole('button', { name: /Show more/ }).click()
  await expect(calls.locator('button.call-line')).toHaveCount(12)
  const bench = page.locator('.predictions-table').getByRole('button', { name: 'Bench only' })
  await bench.click()
  await expect(calls.locator('button.call-line').first()).toBeVisible()
  await calls.locator('button.call-line').first().click()
  await expect(page).toHaveURL(/\/match\//)
  await expect(page.locator('.pair-goal')).toHaveCount(2)
  await expect(page.locator('.pair-goal[data-status="open"]')).toHaveCount(0)
  await page.goto('/#demo/cups')
  await page.getByRole('button', { name: 'Start Mini Cup' }).click()
  await page.getByRole('button', { name: 'Finish season' }).click()
  const cup = page.locator('.cup-page')
  await expect(cup.locator('.my-calls')).toContainText('Your predictions')
  await cup.locator('.ceremony .stat-share > button').click()
  await expect(cup.locator('.ceremony .poster-image img')).toBeVisible()
  await page.getByRole('button', { name: 'Start Mini Cup' }).click()
  await expect(cup.locator('.cup-banner')).toContainText('0 of 8 matches')
  await expect(cup.locator('.cup-roll')).toContainText('All-time titles')
  const menu = page.getByRole('combobox', { name: 'Season', exact: true })
  await menu.selectOption({ index: 1 })
  await expect(cup.locator('.cup-banner')).toContainText('8 of 8 matches')
  await expect(cup.locator('.ceremony')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Finish season' })).toHaveCount(0)
  await menu.selectOption({ index: 0 })
  await expect(cup.locator('.cup-banner')).toContainText('0 of 8 matches')
  await expect(cup.locator('.cup-if')).toBeVisible()
  await expect(page.locator('button button')).toHaveCount(0)
})
