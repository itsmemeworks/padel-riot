import { test, expect, type Page } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { highlights } from '../shared/highlights'
import { fits, players } from './match-players'

const story = (page: Page) => page.locator('dialog.wrap-show')
const key = (page: Page, name: string) => story(page).getByRole('button', { name, exact: true })
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('a personal year, a club year and a month all follow the confirmed chapter book', async ({
  page,
}) => {
  const { group, me, now } = makeDemo()
  const year = group.games.find((m) => m.score)!.day.slice(0, 4)
  await page.goto('/#demo/wrapped')
  const play = page.locator('.play-year')
  const menu = page.locator('.wrap-year select')
  if (await menu.count()) await menu.selectOption(year)
  for (const who of [me, undefined]) {
    if (!who) await page.locator('.wrap-choice button').last().click()
    const expected = highlights(group, year, who, now)
    await play.click()
    const dlg = story(page)
    await expect(dlg).toBeVisible()
    await expect(key(page, 'Pause')).toHaveCount(0)
    for (const f of expected) {
      await expect(dlg.locator('[data-chapter]')).toHaveAttribute('data-chapter', f.title)
      await expect(dlg.locator('[data-chapter]')).toHaveAttribute('data-figure', f.figure)
      await expect(dlg.locator('.wrap-graphic')).toBeVisible()
      const dims = await dlg.locator('.wrap-total').evaluate((n) => [n.scrollWidth, n.clientWidth])
      expect(dims[0]).toBeLessThanOrEqual(dims[1] + 1)
      await fits(page)
      await page.keyboard.press('ArrowRight')
    }
    await expect(dlg.locator('.wrap-facts button')).toHaveCount(expected.length)
    await dlg.locator('.wrap-facts button').nth(1).click()
    await expect(dlg.locator('[data-chapter]')).toHaveAttribute('data-chapter', expected[1].title)
    await page.keyboard.press('ArrowLeft')
    await expect(dlg.locator('[data-chapter]')).toHaveAttribute('data-chapter', expected[0].title)
    await key(page, 'Close').click()
    await expect(dlg).toHaveCount(0)
  }
  const month = page.locator('.wrap-month[data-playable=true]').first()
  const period = await month.getAttribute('data-period')
  await month.click()
  const expected = highlights(group, period!, undefined, now)
  await expect(story(page).locator('[data-chapter]')).toHaveAttribute('data-figure', expected[0].figure)
  await page.keyboard.press('Escape')
  await expect(month).toBeFocused()
})
test('automatic playback holds, pauses for share and resumes on the same frame. No real names or photos cross the privacy switches', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#demo/wrapped')
  await page.locator('.wrap-choice button').last().click()
  await page.locator('.play-year').click()
  const dlg = story(page),
    frame = dlg.locator('[data-chapter]')
  await expect(key(page, 'Pause')).toBeVisible()
  await page.waitForTimeout(420)
  await expect(frame).toHaveAttribute('data-chapter', 'Squad matches')
  const advance = await dlg
    .locator('.wrap-progress span')
    .first()
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
  expect(advance).toBeGreaterThan(0)
  expect(advance).toBeLessThan(0.55)
  await page.keyboard.press('Space')
  await expect(key(page, 'Play')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(frame).toHaveAttribute('data-chapter', 'Most wins')
  const last = await frame.getAttribute('data-chapter')
  await key(page, 'Share').click()
  const sheet = page.locator('.wrap-proof')
  await expect(sheet.locator('.wrap-options [aria-pressed=true]')).toHaveCount(1)
  const alt = sheet.locator('.q-print img')
  await expect(alt).toHaveAttribute('alt', /Jay/)
  await sheet.getByRole('switch', { name: /Names/ }).click()
  await expect(alt).not.toHaveAttribute('alt', /Jay|Thursday Club/)
  await expect(alt).toHaveAttribute('alt', /Player [1-8]/)
  await expect(sheet.getByRole('switch', { name: /Faces/ })).toHaveAttribute('aria-checked', 'false')
  await sheet.locator('.wrap-options button').first().click()
  await expect(alt).toHaveAttribute('alt', /96 matches/)
  await expect(alt).not.toHaveAttribute('alt', /Maya|Jay|Max|Thursday Club/)
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(frame).toHaveAttribute('data-chapter', last!)
  await expect(key(page, 'Play')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dlg).toHaveCount(0)
})
test('no pretend score, cold percentages, play or export on a first year with no results', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 1)
  try {
    await s.via(0, 'wrapped')
    await expect(page.locator('.wrap-empty')).toBeVisible()
    await expect(page.locator('.play-year')).toHaveCount(0)
    await expect(page.locator('.wrap-empty')).not.toContainText('%')
    await expect(page.locator('.wrap-fan')).toHaveCount(0)
    await expect(page.locator('.screen-tools button')).toHaveCount(0)
    await fits(page)
  } finally {
    await s.cleanup()
  }
})
test('in reduced motion a full frame stays up for reading and a keyboard can step through without a timer', async ({
  page,
}) => {
  await page.goto('/#demo/wrapped')
  await page.locator('.play-year').click()
  const dlg = story(page)
  const frame = dlg.locator('[data-chapter]')
  await expect(frame).toHaveAttribute('data-chapter', 'Your matches')
  await expect(key(page, 'Next')).toBeVisible()
  await page.waitForTimeout(4800)
  await expect(frame).toHaveAttribute('data-chapter', 'Your matches')
  await key(page, 'Next').click()
  await expect(frame).toHaveAttribute('data-chapter', 'Win rate')
  await page.keyboard.press('Escape')
  await expect(page.locator('.play-year')).toBeFocused()
})
