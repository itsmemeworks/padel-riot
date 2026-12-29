import { test, expect, type Page } from '@playwright/test'
import { picture } from './readability'
import { players, fits } from './match-players'

const tap = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export async function demoSeason(page: Page) {
  await page.goto('/#demo/cups/start')
  await tap(page, 'Start a Mini Cup').click()
  await tap(page, 'Start it and tell everyone').click()
  await expect(page.locator('.season-board')).toContainText('0 of 8 played')
  for (let i = 0; i < 3; i++) {
    await tap(page, 'Play one round').click()
    await expect(page.locator('.season-board')).toContainText(i + 1 + ' of 8 played')
  }
}
test('What if changes this Cup alone, restores its table and separates playing from predictions', async ({
  page,
}) => {
  await demoSeason(page)
  const table = page.locator('.season-board tbody')
  const before = await table.textContent()
  await page.locator('button[data-cup="whatif"]:visible').first().click()
  await expect(page).toHaveURL(/\/whatif$/)
  const choices = page.locator('.season-if button')
  await expect(choices).toHaveCount(3)
  await expect(tap(page, 'Draw')).toHaveAttribute('aria-pressed', 'false')
  await tap(page, 'Draw').click()
  await expect(tap(page, 'Draw')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Not real', { exact: true })).toBeVisible()
  await expect(page.locator('.season-board')).toContainText('6–4 4–6')
  await expect(table).not.toHaveText(before!)
  await tap(page, 'Draw').click()
  await expect(page.getByText('Not real', { exact: true })).toHaveCount(0)
  expect(await table.textContent()).toBe(before)
  await choices.first().click()
  await choices.last().click()
  await expect(choices.last()).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.season-board')).toContainText('6–4 6–4')
  await tap(page, 'Back').first().click()
  await expect(page.locator('.season-board')).toContainText('3 of 8 played')
  expect(await table.textContent()).toBe(before)
  await page.locator('button[data-cup="table"]').first().click()
  await expect(page).toHaveURL(/\/table$/)
  const tie = tap(page, 'Tie-breaks').first()
  if (await tie.isVisible()) await tie.click()
  await expect(page.getByRole('columnheader', { name: 'Sets', exact: true })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Games', exact: true })).toBeVisible()
  await fits(page)
})
test('the live forecast keeps the original score, rows, rankings and title race separate', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await demoSeason(page)
  const table = page.locator('.season-board tbody'),
    race = page.locator('.season-race')
  await expect(race).toBeVisible()
  const before = await table.textContent()
  const calls = await race.innerText()
  const win = page.locator('.season-if button').first()
  await win.click()
  await expect(page.locator('.season-board')).toContainText('Not real')
  expect(await race.innerText()).not.toEqual(calls)
  await win.click()
  await expect(page.locator('.season-board')).toContainText('3 of 8 played')
  expect(await race.innerText()).toEqual(calls)
  expect(await table.textContent()).toEqual(before)
  await win.click()
  await tap(page, 'Play one round').click()
  await expect(page.locator('.season-board')).toContainText('4 of 8 played')
  await expect(page.locator('.season-board .season-tag')).toHaveCount(0)
  await expect(page.locator('.season-if [aria-pressed="true"]')).toHaveCount(0)
  await expect(page.locator('.squad-racket')).toHaveCSS('background-image', /racket-on-dark/)
  await fits(page)
})
test('closing early is organiser only, names no new champion and can be checked later by keyboard', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.act(0, { type: 'cup', format: 'mini', title: 'First season' })
    const c = (await s.get()).group.cups[0]
    const p = await s.via(1, 'cups/' + c.id + '/end')
    await expect(tap(p, 'End it, no champion')).toHaveCount(0)
    await expect(p.locator('main')).toContainText('Maya')
    await s.via(0, 'cups/' + c.id)
    await tap(page, 'End the Cup early').click()
    await tap(page, 'Keep playing').click()
    expect((await s.get()).group.cups[0].endedEarly).toBeFalsy()
    await tap(page, 'End the Cup early').click()
    await tap(page, 'End it, no champion').click()
    await expect(page.getByRole('heading', { name: 'Nobody won this one.' })).toBeVisible()
    await tap(page, 'Start a Cup').click()
    await tap(page, 'Start a Mini Cup').click()
    await tap(page, 'Start it and tell everyone').click()
    await expect(page.locator('.season-board')).toContainText('0 of 4 played')
    const seasons = page.locator('button[aria-haspopup="listbox"]')
    await seasons.click()
    const options = page.getByRole('option')
    await expect(options).toHaveCount(2)
    await page.keyboard.press('Escape')
    await expect(seasons).toBeFocused()
    await seasons.click()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: 'Nobody won this one.' })).toBeVisible()
    await expect(tap(page, 'End the Cup early')).toHaveCount(0)
    await expect(tap(page, 'Add a Cup night')).toHaveCount(0)
    await fits(page)
  } finally {
    await s.cleanup()
  }
})

test('a short Cup keeps the resting predictions distinct, shows an empty decisions feed and offers a booking', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.act(0, { type: 'cup', format: 'mini', title: 'Late summer' })
    const c = (await s.get()).group.cups[0]
    await s.via(0, 'cups/' + c.id + '/calls')
    await expect(page.getByRole('heading', { name: 'Nobody’s called one yet.' })).toBeVisible()
    await tap(page, 'Only when resting').click()
    await expect(
      page.getByRole('heading', { name: 'Nobody sitting out has made a call yet.' }),
    ).toBeVisible()
    await expect(page.locator('.season-tips tbody tr')).toHaveCount(5)
    await expect(page.locator('.season-tips .season-place').first()).toHaveText('–')
    await fits(page)
    await tap(page, 'Back').first().click()
    await page.locator('.season-links').getByRole('button', { name: 'Decisions' }).click()
    await expect(page.locator('main')).toContainText('No decisions yet.')
    await tap(page, 'Back').first().click()
    await tap(page, 'All of them').click()
    await expect(tap(page, 'Add a Cup night')).toBeEnabled()
    await fits(page)
  } finally {
    await s.cleanup()
  }
})

test('Cup details keep the race or table beside the choice from 1100 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await demoSeason(page)
  const notice = page.locator('.one-message .toast')
  await expect(notice).toHaveText('Demo results updated')
  await notice.click()
  await expect(notice).toHaveCount(0)
  await page.locator('button[data-cup="table"]').first().click()
  await expect(page).toHaveURL(/\/table$/)
  const root = page.url().replace(/\/table$/, '')
  for (const part of ['table', 'whatif', 'race', 'calls', 'fixtures', 'decisions']) {
    await page.goto(root + '/' + part)
    await expect(page.locator('.season-single .night-title').first()).toBeVisible()
    for (const width of [1440, 1100, 1099]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => document.fonts.ready)
      const side = page.locator('.season-side')
      if (width < 1100) {
        await expect(side).toHaveCount(0)
      } else {
        const choice = part === 'table' || part === 'whatif' ? '.season-race' : '.season-board'
        const partner = side.locator(choice)
        await picture(page, part + '-' + width)
        await expect.soft(partner, part).toBeVisible({ timeout: 500 })
        const l = await page.locator('.season-single').boundingBox(),
          r = await partner.boundingBox()
        if (l && r) {
          expect.soft(l.x + l.width, part).toBeLessThan(r.x)
          expect.soft(r.y, part).toBeLessThan(l.y + 100)
        }
        await fits(page)
      }
    }
  }
})
