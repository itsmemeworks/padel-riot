import { demoLanguage } from './demo-size'
import { picture } from './readability'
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
  await expect(page.locator('.season-intro')).toBeVisible()
})

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first()
async function start(p: Page) {
  await p.goto('/#demo/cups/start')
  await button(p, 'Start a Mini Cup').click()
  await button(p, 'Start it and tell everyone').click()
  await expect(p.locator('.season-board')).toContainText('0 of 8 played')
}

test('test an outcome without saving, play a Cup to its last match, then replay and inspect every award', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await start(page)
  const tap = (name: string) => button(page, name).click()
  const board = page.locator('.season-board')
  await tap('Play one round')
  await tap('What if?')
  await expect(page.locator('.season-example')).toContainText('Example teams')
  const choices = page.locator('.season-if button')
  const points = () =>
    board.locator('tbody tr').evaluateAll((rows) =>
      rows.map((row) => ({
        name: row
          .getAttribute('aria-label')!
          .split(',')[0]
          .replace(/^\d+\.\s*/, ''),
        points: Number(row.querySelector('.season-points')!.textContent),
      })),
    )
  const before = await points()
  expect(before).toHaveLength(8)
  async function win(side: 0 | 2) {
    const choice = choices.nth(side)
    const winners = (await choice.getAttribute('title'))!.split(' & ')
    expect(winners).toHaveLength(2)
    await choice.click()
    await expect(choice).toHaveAttribute('aria-pressed', 'true')
    await expect(board).toContainText('6–4 6–4')
    const after = await points()
    for (const row of before) {
      const gain = winners.includes(row.name) ? 3 : 0
      expect(after.find((r) => r.name === row.name)?.points).toBe(row.points + gain)
    }
    await picture(page, side ? 'forecast-b' : 'forecast-a')
  }
  await win(0)
  await tap('Draw')
  await expect(page.locator('.season-single')).toContainText('1 pt')
  await win(2)
  await tap('Back')
  await expect(board).toContainText('1 of 8 played')
  expect(await points()).toEqual(before)
  if (!(await page.locator('.season-track:visible').count())) await tap('Who can still win it')
  await expect(page.locator('.season-track:visible')).toHaveCount(8)
  if (page.url().endsWith('/race')) await tap('Back')
  for (let i = 2; i < 8; i++) {
    await tap('Play one round')
    await expect(board).toContainText(i + ' of 8 played')
  }
  await tap('What if?')
  await tap('Draw')
  await expect(page.locator('.season-single')).toContainText(/takes it|share it|champion/i)
  await tap('Back')
  await tap('Finish season')
  await expect(board).toContainText('8 of 8 played')
  await expect(button(page, 'What if?')).toHaveCount(0)
  await expect(board.locator('tbody tr')).toHaveCount(8)
  const tie = board.getByRole('button', { name: 'Tie-breaks' })
  if (await tie.isVisible()) await tie.click()
  await expect(board.getByRole('columnheader', { name: 'Games', exact: true })).toBeVisible()
  await tap('Back')
  const leaders = await page.locator('.season-top').innerText()
  await tap('Season awards')
  const stage = page.locator('.prize-focus')
  const first = await stage.locator('.player-label').first().innerText()
  expect(leaders.toUpperCase()).toContain(first.toUpperCase())
  await tap('Next')
  await expect(page.locator('.prize-track [aria-current]')).toHaveAttribute('data-at', '1')
  await tap('Play')
  await expect(button(page, 'Pause')).toBeVisible()
  await tap('Pause')
  if (await button(page, 'See them all').isVisible()) await tap('See them all')
  const list = page.locator('.prize-list button')
  expect(await list.count()).toBeGreaterThanOrEqual(4)
  await list.last().click()
  await expect(stage).toContainText(/wooden spoon/i)
  await expect(button(page, 'Play')).toBeEnabled()
  await stage.locator('.person-link').first().click()
  await expect(page).toHaveURL(/\/player\//)
  await tap('Back')
  await expect(stage).toContainText(/wooden spoon/i)
  await tap('Close')
  await expect(board).toContainText('8 of 8 played')
  await expect(page.locator('button button')).toHaveCount(0)
})

test('title projections and awards fit at 320px in every language without forced animation', async ({
  page,
}) => {
  test.setTimeout(125000)
  await page.setViewportSize({ width: 320, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await start(page)
  const selector =
    '.season-board,.season-if,.season-if button,.season-track,.season-single,.prize-list,.prize-list button,.prize-focus,.story-buttons,.prize-actions,.prize-column,.season-results,.season-demo,.season-option'
  for (const phase of ['preview', 'awards']) {
    if (phase === 'preview') await button(page, 'Play one round').click()
    else await button(page, 'Finish season').click()
    for (const lang of Object.keys(languages)) {
      await demoLanguage(page, lang)
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang + '(-|$)', 'i'))
      await fit(page, selector)
      await page.locator('.season-board [data-cup="table"]').click()
      const tabs = page.locator('.season-table-switch button')
      await expect(tabs.nth(1)).toBeVisible()
      await fit(page, selector)
      await tabs.first().click()
      await fit(page, selector)
      await page.locator('.season-cap button').first().click()
      if (phase === 'preview') {
        await page.locator('button[data-cup=whatif]:visible').first().click()
        await page.locator('.season-if button').first().click()
        await expect(page.locator('.season-board .season-tag')).toBeVisible()
        await fit(page, selector)
        await page.locator('.season-cap button').first().click()
      } else {
        await page.locator('.season-desk>.season-buttons .btn.soft').click()
        await expect(page.locator('.prize-focus')).toBeVisible()
        await expect(page.locator('.prize-track [aria-current]')).toHaveAttribute('data-at', '0')
        await expect(page.locator('.prize-focus')).toHaveCSS('animation-name', 'none')
        await fit(page, selector)
        await page.locator('.prize-actions .season-line').click()
        await expect(page.locator('.prize-list button').last()).toBeVisible()
        await fit(page, selector)
        await page.locator('.prize-list button').last().click()
        await page.locator('.season-cap button').first().click()
      }
      await demoLanguage(page, 'en')
      await expect(page.locator('html')).toHaveAttribute('lang', /^en/)
    }
  }
})

test('review picks, open a result and switch back to an earlier Cup without changing the active season', async ({
  page,
}) => {
  await page.goto('/#demo/stats/picks')
  const calls = page.locator('.q-guesses > section')
  await expect(calls).toContainText('Best run')
  const log = calls.getByRole('button').filter({ has: page.locator('.q-label') })
  await expect(log).toHaveCount(10)
  await calls.getByRole('button', { name: /Show .* more/ }).click()
  await expect(log).toHaveCount(20)
  await button(page, 'Sitting out').click()
  await expect(log.first()).toBeVisible()
  await log.first().click()
  await expect(page).toHaveURL(/\/match\/[^/]+\/call$/)
  await expect(page.locator('.calls-read[data-final=true]')).toBeVisible()
  await button(page, 'Back to the match').click()
  await expect(page).toHaveURL(/\/match\/[^/]+$/)
  const targets = page.locator('.pair-goal')
  await expect(targets).toHaveCount(2)
  await targets.last().scrollIntoViewIfNeeded()
  await expect(targets.first()).toBeVisible()
  await expect(targets.last()).toBeVisible()
  await expect(page.locator('.pair-goal[data-status="open"]')).toHaveCount(0)
  await picture(page, 'settled-targets')
  await start(page)
  await button(page, 'Finish season').click()
  await button(page, 'Cup predictions').click()
  await expect(page.locator('.season-history .my-calls')).toContainText('Your predictions')
  await button(page, 'Back').click()
  await button(page, 'Season awards').click()
  await button(page, 'Send this one').click()
  await expect(page.locator('.league-card img')).toBeVisible()
  await button(page, 'Close').click()
  await button(page, 'Close').click()
  await button(page, 'Start a Cup').click()
  await button(page, 'Start a Mini Cup').click()
  await button(page, 'Start it and tell everyone').click()
  const table = page.locator('.season-board')
  await expect(table).toContainText('0 of 8 played')
  await button(page, 'Past winners').click()
  await expect(page.locator('.season-honours').first()).toBeVisible()
  await button(page, 'Back').click()
  const menu = page.locator('.season-picker')
  await menu.click()
  await page.locator('.season-option').nth(1).click()
  await expect(table).toContainText('8 of 8 played')
  await expect(button(page, 'Season awards')).toBeVisible()
  await expect(button(page, 'Finish season')).toHaveCount(0)
  await menu.click()
  await page.locator('.season-option').first().click()
  await expect(table).toContainText('0 of 8 played')
  await expect(button(page, 'Play one round')).toBeEnabled()
  await expect(page.locator('button button')).toHaveCount(0)
})
