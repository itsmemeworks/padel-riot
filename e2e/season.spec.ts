import { test, expect, type Page, type Locator } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { checkLabel, contrastOverGrain } from './readability'

function btn(p: Page | Locator, name: string | RegExp) {
  return p.getByRole('button', { name, exact: typeof name === 'string' })
}
function section(p: Page, name: string) {
  return p.getByRole('group', { name, exact: true })
}
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})
test('read a win-rate window, pin its score and follow the player to the same match', async ({
  page,
}, info) => {
  await page.goto('/#demo/player/p0')
  const trend = page.locator('.q-rolling')
  const slider = trend.getByRole('slider', { name: /Maya’s form, match by match/ })
  await expect(slider).toBeVisible()
  if (info.project.name === 'desktop') {
    await trend.locator('.q-chart').hover({ position: { x: 3, y: 24 } })
    await expect(trend).toContainText('first match')
    await page.mouse.move(0, 0)
    await expect(trend).toContainText('last ten')
  }
  await slider.press('Home')
  await expect(slider).toHaveAttribute('aria-valuetext', /Match 1 of \d+.*%/)
  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuetext', /Match 2 of \d+.*%/)
  const match = trend.getByRole('button', { name: /View match/ })
  await expect(match).toBeVisible()
  const label = await match.innerText()
  if (info.project.name === 'desktop') {
    await trend.locator('.q-chart').hover({ position: { x: 2, y: 24 } })
    await match.hover()
  }
  await expect(slider).toHaveValue('2')
  await match.click()
  await expect(page).toHaveURL(/#demo\/match\//)
  const url = page.url()
  await page.goBack()
  await expect(page).toHaveURL(/player\/p0$/)
  await slider.press('Home')
  await slider.press('ArrowRight')
  await expect(match).toHaveText(label)
  await match.click()
  await expect(page).toHaveURL(url)
})
test('follow a partner or opponent through the avatar matrix and compare two exact teams', async ({
  page,
}) => {
  await page.goto('/#demo/stats/pairs')
  const table = page.getByRole('table', { name: 'Win rate together' })
  await expect(table.locator('tbody tr')).toHaveCount(8)
  const n = await table.locator('thead tr > *').count()
  await expect(table.locator('th .avatar').first()).toBeVisible()
  await expect(table.locator('tbody th[scope=row] [data-form-player]')).toHaveCount(8)
  await expect(table.locator('thead th[scope=col] [data-form-player]')).toHaveCount(n - 1)
  await expect(page.locator('.form-hint')).toHaveCount(0)
  const cell = btn(table, /^Maya with Jay:/)
  await expect(cell.locator('span')).toHaveText(/^\d+$/)
  await expect(cell.locator('small')).toHaveText(/^\d+$/)
  await expect(cell).toHaveAccessibleName(/^Maya with Jay: \d+%, \d+ matches/)
  if (n < 9) {
    const pager = page.locator('.matrix-wrap')
    await btn(pager, 'Next').click()
    await expect(btn(table, /^Maya with Max:/)).toBeVisible()
    await btn(pager, 'Previous').click()
  }
  await cell.click()
  if ((page.viewportSize()?.width ?? 0) > 1000)
    await expect(cell).toHaveAttribute('aria-pressed', 'true')
  else await expect(page).toHaveURL(/stats\/pair\/p0\/p2$/)
  const meetings = section(page, 'Show')
  await expect(btn(meetings, 'All')).toHaveAttribute('aria-pressed', 'true')
  await btn(meetings, 'Same side').click()
  const games = page.locator('.q-pair-report .q-result')
  await expect(games.first()).toContainText(/Maya & Jay|Jay & Maya/)
  const matchups = section(page, 'Against which pair?')
  await matchups.getByRole('button').nth(1).click()
  await expect(matchups.getByRole('button').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.q-pair-report')).toContainText(/Best run/)
  await btn(meetings, 'Opposite').click()
  await expect(matchups.getByRole('button').first()).toHaveAttribute('aria-pressed', 'true')
  await expect(games.first()).not.toContainText(/Maya & Jay|Jay & Maya/)
  await page.goto('/#demo/stats/rivals')
  if (await btn(page, 'Everybody').count()) await btn(page, 'Everybody').click()
  const rivals = page.getByRole('table', { name: 'Win rate of the row against the column' })
  await btn(rivals, /^Jay against Maya:/).click()
  await expect(page.locator('.stand-off')).toHaveAccessibleName(/Jay.*Maya/)
  await page.goto('/#demo/stats/teams')
  const filters = section(page, 'Order')
  const first = page.locator('.lineups button[data-team]').first()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  const sides = page.locator('.team-counts [data-total]')
  const values = await sides.allTextContents()
  expect(values).toHaveLength(4)
  await btn(page, 'Swap sides').click()
  await expect(sides).toHaveText([values[1], values[0], values[3], values[2]])
  await btn(filters, 'Closest').click()
  await expect(btn(filters, 'Closest')).toHaveAttribute('aria-pressed', 'true')
  await btn(section(page, 'Whose numbers?'), /Maya/).click()
  const picks = await page.locator('.lineups button[data-team]').allTextContents()
  expect(picks.length).toBeGreaterThan(1)
  expect(picks.every((name) => name.includes('Maya'))).toBe(true)
  await btn(filters, 'Latest').click()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
test('review preview is labelled in the share preview and only agreed results go in the CSV', async ({
  page,
}) => {
  await page.goto('/#demo/stats')
  const total = page.getByRole('slider', { name: 'Rankings after match' })
  const review = page.getByRole('switch', { name: /Count results still in review/ })
  await expect(total).toHaveValue('96')
  await review.click()
  await expect(total).toHaveValue('97')
  await expect(page.locator('.q-review')).toContainText('3 of four have agreed it')
  await btn(page, 'More in Stats').click()
  await page.getByRole('menuitem', { name: 'Export results' }).click()
  const panel = page.getByRole('dialog')
  await expect(panel).toContainText(/agreed result/)
  await expect(panel.getByRole('row')).toHaveCount(3)
  const csv = page.waitForEvent('download')
  await btn(panel, 'Download the file').click()
  const book = await csv
  expect(book.suggestedFilename()).toContain('all.csv')
  expect((await readFile(await book.path(), 'utf8')).trim().split(/\r?\n/)).toHaveLength(97)
  await btn(panel, 'Back to Stats').click()
  await expect(total).toHaveValue('97')
  await btn(page, 'Share').click()
  const preview = panel.locator('.q-print img')
  await expect(preview).toHaveAttribute('alt', /Including reviews/)
  await expect(preview).toHaveAttribute('alt', /Jay|Maya|Finn/)
  await expect
    .poll(() => preview.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight]))
    .toEqual([1080, 1350])
  await panel.getByRole('switch', { name: /Names/ }).click()
  await expect(preview).toHaveAttribute('alt', /Player 1/, { timeout: 12000 })
  await expect(preview).not.toHaveAttribute('alt', /Jay|Maya|Finn|Ruby|Liv|Nico|Max|Zoe/)
  await expect(btn(panel, /^(Download|Share) it$/)).toBeEnabled()
  await page.keyboard.press('Escape')
  await review.click()
  await expect(total).toHaveValue('96')
  await page.goto('/#demo/stats/months')
  await expect(page.locator('.month-row').first()).toContainText('%')
  await page.goto('/#demo/stats/records')
  await expect(page.locator('.record-case').first()).toBeVisible()
})
test('a pin follows its player, with a direct route to the goal and a separate full gallery', async ({
  page,
}) => {
  await page.goto('/#demo/achievements/p0')
  await expect(page.locator('.wall-medal .club-medal')).toHaveCount(70)
  await expect(page.locator('.medal-moment')).toHaveCount(0)
  await btn(section(page, 'Show badges'), 'To get').click()
  await page.locator('.wall-medal').last().click()
  const name = (await page.locator('.medal-detail h2').textContent())!
  await btn(page, 'Chase this one').click()
  await expect(btn(page, 'Stop chasing it')).toBeVisible()
  if (await page.locator('.wall-sheet').isVisible()) await page.keyboard.press('Escape')
  await page.goto('/#demo/home')
  const strip = page.locator('.home-target')
  await expect(strip).toContainText('Pinned')
  await expect(strip).toContainText(name)
  await strip.click()
  await expect(page.locator('.medal-detail h2')).toHaveText(name)
  await btn(page, 'Stop chasing it').click()
  await expect(btn(page, 'Chase this one')).toBeVisible()
  if (await page.locator('.wall-sheet').isVisible()) await page.keyboard.press('Escape')
  await btn(page.locator('.tab-bar'), 'Stats').click()
  await page.locator('.q-bag').click()
  await expect(page.locator('.wall-medal').first()).toBeVisible()
})
test('match stakes lead to real profiles and desktop form hints can be dismissed', async ({
  page,
}, info) => {
  await page.goto('/#demo/match/predict')
  const rider = page.locator('main [data-form-player]').first()
  await expect(rider).toBeVisible()
  await rider.click()
  await expect(page.locator('.q-rolling')).toBeVisible()
  if (info.project.name === 'desktop') {
    await page.goto('/#demo/stats/pairs')
    await page.locator('.matrix-side[data-form-player=p0]').hover()
    const hint = page.locator('.form-hint')
    await expect(hint).toContainText('Recent form')
    await page.keyboard.press('Escape')
    await expect(hint).toBeHidden()
  }
})
test('a first visit is quiet and one or more new awards show once on this browser', async ({ page }) => {
  await page.goto('/#demo/home')
  await expect(page.locator('.home-target')).toBeVisible()
  // The target renders before the effect that records Maya’s first visit.
  const key = 'riot:earned:sample:p0'
  const readAwards = () => page.evaluate((k) => localStorage.getItem(k), key)
  await expect.poll(readAwards).toMatch(/^[^,]+,/)
  const earned = await readAwards()
  await expect(page.locator('.medal-moment')).toHaveCount(0)
  // Recreate the local baseline from before the latest award, leaving all game data alone.
  await page.evaluate(
    (k) => localStorage.setItem(k, localStorage.getItem(k)!.split(',').slice(1).join(',')),
    key,
  )
  await page.reload()
  await expect(page.locator('.medal-moment')).toContainText('Badge unlocked')
  const contrast = await page.locator('.medal-moment').evaluate((note) => {
    const app = note.closest<HTMLElement>('.app.club')!
    const previous = app.dataset.palette,
      day = app.classList.contains('day')
    const luminance = (rgb: string) => {
      const [r, g, b] = rgb
        .match(/[\d.]+/g)!
        .map((v) => Number(v) / 255)
        .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const ratios: number[] = []
    for (const palette of ['riot', 'clay', 'mint', 'electric', 'violet'])
      for (const light of [false, true]) {
        if (palette === 'riot') delete app.dataset.palette
        else app.dataset.palette = palette
        app.classList.toggle('day', light)
        const bg = luminance(getComputedStyle(note).backgroundColor)
        for (const item of note.querySelectorAll(
          'small, .medal-words p, .medal-words b:not(.club-medal b)',
        )) {
          const fg = luminance(getComputedStyle(item).color)
          ratios.push((Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05))
        }
      }
    if (previous) app.dataset.palette = previous
    else delete app.dataset.palette
    app.classList.toggle('day', day)
    return Math.min(...ratios)
  })
  expect(contrast).toBeGreaterThanOrEqual(4.5)
  const share = btn(page.locator('.medal-moment'), 'Show it off')
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    const words = page.locator('.medal-moment .medal-words')
    await checkLabel(words.locator('.night-lead'), 'Medal details ' + colorScheme)
    await checkLabel(words.locator('.q-line > b'), 'Medal holders ' + colorScheme)
    const ratio = await contrastOverGrain(share)
    console.log('Medal sharing', colorScheme, ratio.toFixed(3))
    expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
  }
  await expect.poll(readAwards).toBe(earned)
  await page.locator('.medal-actions .primary').click()
  await expect(page.locator('.medal-detail h2')).toBeVisible()
  await page.reload()
  await expect(page.locator('.medal-detail h2')).toBeVisible()
  await expect.poll(readAwards).toBe(earned)
  await expect(page.locator('.medal-moment')).toHaveCount(0)
})

test('Wrapped privacy covers the image and recap text. Explicit story playback pauses and returns to the same slide', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          ;(window as any).clip = text
        },
      },
    })
  })
  await page.goto('/#demo/wrapped')
  await page.locator('.wrap-choice button').last().click()
  await page.locator('.play-year').click()
  const dialog = page.getByRole('dialog', { name: 'Play Wrapped' })
  const frame = dialog.locator('[data-chapter]')
  await btn(dialog, 'Next').click()
  await expect(frame).toHaveAttribute('data-chapter', 'Most wins')
  await btn(dialog, 'Share').click()
  const preview = page.locator('.wrap-proof')
  const image = preview.locator('.q-print img')
  await expect(image).toHaveAttribute('alt', /Jay/)
  const identity = preview.getByRole('switch', { name: /Names/ })
  await identity.click()
  await expect(image).toHaveAttribute('alt', /Player \d/)
  await expect(image).not.toHaveAttribute('alt', /Jay|Thursday Club/)
  await btn(preview, 'Words').click()
  const text = await page.evaluate(() => (window as any).clip)
  expect(text).toMatch(/Player \d/)
  expect(text).not.toMatch(/Maya|Finn|Ruby|Jay|Nico|Max|Zoe|Liv|Thursday Club/)
  await page.keyboard.press('Escape')
  await expect(frame).toHaveAttribute('data-chapter', 'Most wins')
  await expect(dialog.locator('.wrap-item')).not.toContainText('Jay')
  await btn(dialog, 'Share').click()
  await expect(identity).toHaveAttribute('aria-checked', 'false')
  await identity.click()
  await preview.getByRole('switch', { name: /Faces/ }).click()
  await expect(image).toHaveAttribute('alt', /Jay/)
  await page.keyboard.press('Escape')
  await expect(frame).toHaveAttribute('data-chapter', 'Most wins')
  await expect(frame).toContainText('Jay')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('a player can open the scorecards behind each percentage and return to their profile', async ({
  page,
}) => {
  await page.goto('/#demo/match/predict')
  await page.locator('main [data-form-player]').first().click()
  const scores = btn(page.locator('.player-sections'), 'Scores')
  if (await scores.isVisible()) await scores.click()
  const card = page.locator('.player-finishes')
  const row = card.locator('.player-split')
  await expect(row).toHaveCount(10)
  const first = card.getByRole('button', { name: /Opening sets won/ })
  await expect(first).toContainText(/\d+ of \d+/)
  await first.click()
  await expect(first).toHaveAttribute('aria-expanded', 'true')
  await expect(card.locator('.q-result').first()).toBeVisible()
  const tie = card.getByRole('button', { name: /Tie-breaks won/ })
  await tie.click()
  await expect(tie).toHaveAttribute('aria-expanded', 'true')
  await expect(first).toHaveAttribute('aria-expanded', 'false')
  await expect(tie).toBeInViewport({ ratio: 0.95 })
  await expect(card.locator('.q-result').first()).toBeInViewport({ ratio: 0.95 })
  expect(await card.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(1)
  await tie.click()
  await expect(card.locator('.q-games')).toHaveCount(0)
})

test('Wrapped still covers every club match when private. Demo excuses stay inside the squad', async ({
  page,
}) => {
  await page.goto('/#demo/wrapped')
  await page.locator('.wrap-choice button').last().click()
  const excuses = page.locator('.excuse-line')
  await expect(excuses).toHaveCount(3)
  const quotes = await excuses.locator('b[dir]').allTextContents()
  await page.locator('.head-tools .q-tool:has(.lucide-share-2)').click()
  const sheet = page.locator('.wrap-proof')
  await sheet.getByRole('switch', { name: /Names/ }).click()
  const image = sheet.locator('.q-print img')
  await expect(image).toHaveAttribute('alt', /96 matches/)
  await expect(image).not.toHaveAttribute('alt', /Maya|Jay|The Thursday Club/)
  for (const quote of quotes) expect(await image.getAttribute('alt')).not.toContain(quote.slice(1, -1))
})
