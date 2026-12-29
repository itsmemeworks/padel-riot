import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { makeDemo } from '../shared/demo'
import { history } from '../shared/model'
import { leaderboard } from '../shared/stats'

test('season replay can restart, pause, reach the last frame and revisit any match', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?lang=en#demo/stats')
  const race = page.getByRole('region', { name: 'Ranking replay' })
  const cursor = race.getByRole('slider', { name: 'Rankings after match' })
  await expect(cursor).toHaveValue('96')
  await race.getByRole('button', { name: 'Play the season' }).click()
  await expect.poll(async () => Number(await cursor.inputValue()), { timeout: 4600 }).toBeGreaterThan(6)
  await race.getByRole('button', { name: 'Pause' }).click()
  expect(Number(await cursor.inputValue())).toBeLessThan(60)
  const g = makeDemo().group
  await cursor.press('Home')
  await expect(cursor).toHaveValue('1')
  await expect(race.locator('.lane[data-played="0"]')).toHaveCount(g.players.length - 4)
  await expect(race.locator('.lane[data-played="0"]').first()).not.toContainText('%')
  await expect(page.getByRole('heading', { name: 'Too early to call.' })).toBeVisible()
  await cursor.press('End')
  await cursor.press('ArrowLeft')
  await expect(cursor).toHaveValue('95')
  const rows = leaderboard(g.players, history(g).slice(1))
  const runner = race.locator('.lane').filter({ hasText: '%' }).first()
  await expect(runner).toBeVisible()
  for (const [i, row] of rows.entries()) {
    const lane = race.locator('.lane[data-place="' + (i + 1) + '"]')
    await expect(lane).toHaveAttribute(
      'aria-label',
      new RegExp(
        ((row.wins * 100) / row.total).toLocaleString('en-GB', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }) + '%',
      ),
    )
  }
  await race.getByRole('button', { name: 'Play the season' }).click()
  await expect(cursor).toHaveValue('96')
  await expect(race.getByRole('button', { name: 'Play the season' })).toBeVisible()
})

test('period and view stick to this squad, keyboard menus close in place and export uses confirmed results', async ({
  page,
}) => {
  await page.goto('/?lang=en#demo/stats')
  const period = page.getByRole('button', { name: /Stats period/ })
  await period.click()
  const menu = page.getByRole('menu', { name: 'Stats period' })
  await expect(menu.getByRole('menuitemradio', { name: /All time/ })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(period).toBeFocused()
  await expect(period).toContainText('Last 90 days')
  await page.getByRole('button', { name: 'Table', exact: true }).click()
  await page.reload()
  await expect(period).toContainText('Last 90 days')
  await expect(page.getByRole('button', { name: 'Table', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Games', exact: true }).click()
  await page
    .getByRole('button', { name: /last five/i })
    .first()
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  const more = page.getByRole('button', { name: 'More in Stats' })
  await more.click()
  await page.keyboard.press('Escape')
  await expect(more).toBeFocused()
  await more.click()
  await page.getByRole('menuitem', { name: 'Export results' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('row')).toHaveCount(3)
  await dialog.getByRole('button', { name: /All time/ }).click()
  const file = page.waitForEvent('download')
  await dialog.getByRole('button', { name: 'Download the file' }).click()
  const bytes = await readFile(await (await file).path())
  expect(bytes.subarray(0, 3).toString('hex')).toBe('efbbbf')
  expect(bytes.toString().trim().split('\n')).toHaveLength(97)
  await dialog.getByRole('button', { name: 'Back to Stats' }).click()
  await expect(period).toContainText('Last 90 days')
})

test('the league picture and clipboard respect both switches even while a previous preview is loading', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset.written = text
        },
      },
    })
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
  })
  await page.goto('/?lang=en#demo/stats')
  const g = makeDemo().group
  const names = g.players.map((p) => p.courtName || p.name)
  const button = page.getByRole('button', { name: 'Share', exact: true })
  await button.focus()
  await button.press('Enter')
  const sheet = page.getByRole('dialog')
  const picture = sheet.locator('.q-print img')
  await expect(picture).toHaveAttribute('alt', new RegExp(names[0]))
  const start = await picture.getAttribute('src')
  await sheet.getByRole('switch', { name: /Names/ }).click()
  const faces = sheet.getByRole('switch', { name: /Faces/ })
  await expect(faces).not.toBeChecked()
  await faces.click()
  await expect(faces).toBeChecked()
  await expect(sheet.getByRole('switch', { name: /Names/ })).not.toBeChecked()
  await faces.click()
  await sheet.getByRole('button', { name: 'Night', exact: true }).click()
  await expect(picture).toHaveAttribute('alt', /Player 1/)
  await expect(picture).not.toHaveAttribute('src', start!)
  await sheet.getByRole('button', { name: 'Words', exact: true }).click()
  const text = await page.locator('html').getAttribute('data-written')
  expect(text).toContain('A padel club, in numbers.')
  const copy = [text, await picture.getAttribute('alt')].join(' ')
  for (const name of [...names, ...g.players.map((p) => p.id), g.name, 'https://'])
    expect(copy).not.toContain(name)
  const download = page.waitForEvent('download')
  await sheet.getByRole('button', { name: 'Download it' }).click()
  const bytes = await readFile(await (await download).path())
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1080, 1350])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toBeFocused()
})

test('returning to the table from an early match restores the current standings and share card', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?lang=en#demo/stats')
  const slider = page.getByRole('slider', { name: 'Rankings after match' })
  await expect(slider).toHaveValue('96')
  const leader = page.locator('.q-heading')
  const tally = page.locator('.q-report .q-trio').first()
  const g = makeDemo().group
  const rows = leaderboard(g.players, history(g)).filter((r) => r.total)
  const lanes = page.locator('.q-race .lane')
  await expect(lanes).toHaveCount(rows.length)
  await expect(lanes.first()).toBeVisible()
  const labels = await lanes.allTextContents()
  const final = await leader.textContent()
  // Phones show one column. The same player sheet stays beside both views on desktop.
  const wide = page.viewportSize()!.width >= 1100
  if (wide) await expect(tally).toBeVisible()
  const numbers = wide ? await tally.textContent() : null
  const proof = async () => {
    await page.getByRole('button', { name: 'Share', exact: true }).click()
    const poster = page.getByRole('dialog').locator('.q-print img')
    await expect(poster).toHaveAttribute('alt', /Match 96 of 96/)
    const value = await poster.getAttribute('alt')
    await page.keyboard.press('Escape')
    await expect(poster).toHaveCount(0)
    return value
  }
  const expected = await proof()
  await slider.press('Home')
  await expect(slider).toHaveValue('1')
  await expect(leader).toContainText('Too early to call.')
  await page.getByRole('button', { name: 'Table', exact: true }).click()
  await expect(slider).toHaveCount(0)
  const grid = page.getByRole('table', { name: 'Overall scores' })
  await expect(grid).toBeVisible()
  await expect(grid.locator('td[aria-label=Played]')).toHaveText(rows.map((r) => String(r.total)))
  await expect(grid.locator('td[aria-label=Won]')).toHaveText(rows.map((r) => String(r.wins)))
  expect(await leader.textContent()).toBe(final)
  if (wide) {
    await expect(tally).toBeVisible()
    expect(await tally.textContent()).toBe(numbers)
  }
  expect(await proof()).toBe(expected)
  await page.getByRole('button', { name: 'Race', exact: true }).click()
  await expect(slider).toHaveValue('96')
  await expect(lanes.first()).toBeVisible()
  expect(await lanes.allTextContents()).toEqual(labels)
  if (wide) {
    await expect(tally).toBeVisible()
    expect(await tally.textContent()).toBe(numbers)
  }
})
