import { test, expect, type Page, type Locator } from '@playwright/test'
import { readFile } from 'node:fs/promises'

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
  await page.goto('/#demo/stats')
  const trend = page.locator('.trend:visible')
  const slider = trend.getByRole('slider', { name: 'Rolling win percentage' })
  await expect(slider).toBeVisible()
  if (info.project.name === 'desktop') {
    await trend.locator('.trend-plot > svg').hover({ position: { x: 4, y: 20 } })
    await expect(trend.getByRole('tooltip')).toContainText('1 played')
    await page.mouse.move(0, 0)
  }
  await slider.press('Home')
  await expect(slider).toHaveAttribute('aria-valuetext', /Match 1 of \d+.*1 played/)
  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuetext', /Match 2 of \d+.*2 played/)
  const match = trend.locator('.match-target')
  await expect(match).toBeVisible()
  const when = await match.innerText()
  await trend.getByRole('button', { name: /Explore Maya/ }).click()
  await expect(page).toHaveURL(/player\/p0$/)
  await slider.press('Home')
  await slider.press('ArrowRight')
  await expect(match).toHaveText(when)
  await match.click()
  await expect(page).toHaveURL(/#demo\/match\//)
})

test('follow a partner or opponent through the avatar matrix and compare two exact teams', async ({
  page,
}) => {
  await page.goto('/#demo/stats')
  await expect(page.locator('.tab-bar button[aria-current=page]')).toContainText('Stats')
  await btn(section(page, 'Stats view'), 'Pairs').click()
  const table = page.locator('.heat-table')
  await expect(table.locator('tbody tr')).toHaveCount(8)
  await expect
    .poll(() =>
      page.evaluate(() => {
        const matrix = document.querySelector('.detailed-matrix .duel-table')!.getBoundingClientRect()
        const top = document.querySelector('.club-header')!.getBoundingClientRect().bottom
        const bottom = document.querySelector('.club-header .tab-bar')!.getBoundingClientRect().top
        if (bottom <= top) return window.scrollY < 2
        return matrix.top >= top && (matrix.bottom <= bottom || matrix.top - top <= 12)
      }),
    )
    .toBe(true)
  await expect(table.locator('th .avatar').first()).toBeVisible()
  await expect(table.locator('tbody th .person-link')).toHaveCount(8)
  await expect(table.locator('thead th .person-link')).toHaveCount(
    (await table.locator('thead th').count()) - 1,
  )
  await expect(page.locator('.form-hint')).toHaveCount(0)
  const cell = btn(table, /^Maya with Jay,/)
  await expect(cell.locator('span')).toHaveText(/^\d+%$/)
  await expect(cell.locator('small')).toHaveText(/^\d+$/)
  await cell.click()
  await expect(cell).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.fight-person b')).toHaveText(['Maya', 'Jay'])
  await expect(page.locator('.duo-streak')).toContainText(/Streak · .+Best \d+W · Worst \d+L/)
  const meetings = page.locator('.meetings').getByLabel('Recent meetings')
  await expect(meetings).toHaveValue('with')
  const counts = (await meetings.locator('option').allTextContents()).map((s) =>
    Number(s.split(' · ')[1]),
  )
  expect(counts[0]).toBe(counts[1] + counts[2])
  await meetings.selectOption('all')
  await expect(page.locator('.meeting-row')).toHaveCount(5)
  await expect(page.locator('.meeting-row > small').first()).toHaveText(/Partners|Rivals/)
  await meetings.selectOption('against')
  await expect(page.locator('.meeting-row')).toHaveCount(0)
  await expect(page.locator('.meetings .result').first()).toBeVisible()
  const opponents = page.locator('.pair-history').getByLabel('Opposition')
  await opponents.selectOption({ index: 1 })
  await expect(page.locator('.pair-history .duo-team-scores')).toBeVisible()
  await expect(meetings).toHaveCount(0)
  await expect(page.locator('.pair-history .series-breakdown')).toContainText('Comeback wins')
  await btn(section(page, 'Grid mode'), 'Rivals').click()
  await btn(table, /^Jay against Maya,/).click()
  await expect(page.locator('.fight-person b')).toHaveText(['Jay', 'Maya'])
  await expect(page.locator('.fight-person strong')).toHaveCount(2)
  if ((page.viewportSize()?.width ?? 0) < 600) {
    await btn(page, 'Next columns').click()
    await expect(btn(table, /^Maya against Max,/)).toBeVisible()
    await btn(page, 'Previous columns').click()
  }
  await btn(section(page, 'Stats view'), 'Head-to-head').click()
  await btn(section(page, 'Head-to-head'), 'Teams').click()
  await expect(page.getByRole('heading', { name: 'Team matchups' })).toBeVisible()
  const picker = page.getByLabel('Teams', { exact: true })
  await picker.selectOption({ index: 1 })
  const matchup = await picker.locator('option:checked').innerText()
  const sides = page.locator('.duo-team-scores strong')
  const values = await sides.allTextContents()
  await btn(page, 'Swap teams').click()
  await expect(picker.locator('option:checked')).toHaveText(matchup.split(' vs ').reverse().join(' vs '))
  await expect(sides).toHaveText([...values].reverse())
  await expect(page.locator('.duo-choice.chosen .match-target')).toHaveAttribute(
    'aria-label',
    matchup.split(' vs ').reverse().join(' vs '),
  )
  await btn(section(page, 'Scoring unit'), 'Games').click()
  await expect(btn(section(page, 'Scoring unit'), 'Games')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.stat-share').first()).toBeVisible()
  const filters = page.locator('.team-sort select')
  await filters.last().selectOption('tight')
  await expect(page.locator('.duo-choice.chosen .match-target b')).toHaveText(/^(\d+)–\1$/)
  await filters.first().selectOption({ label: 'Maya' })
  const options = await picker.locator('option').allTextContents()
  expect(options.length).toBeGreaterThan(1)
  expect(options.every((name) => name.includes('Maya'))).toBe(true)
  await filters.last().selectOption('recent')
  await expect(page.locator('.duo-choice .match-target').first()).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
test('review preview is labelled in the share preview and CSV, with anonymised card option', async ({
  page,
}) => {
  await page.goto('/#demo/stats')
  const totals = page.locator('.season-summary')
  await expect(totals).toContainText('96')
  await page.locator('.verified-filter').click()
  await expect(totals).toContainText('97')
  await expect(page.locator('.season-note')).toContainText('1 under review')
  const csv = page.waitForEvent('download')
  await btn(page, 'Export CSV').click()
  const book = await csv
  expect(book.suggestedFilename()).toContain('-preview.csv')
  expect(
    (await readFile(await book.path(), 'utf8')).trim().split(/\r?\n/).length,
  ).toBeGreaterThanOrEqual(98)
  const panel = page.locator('.stat-share').first()
  await btn(panel, 'Share card').click()
  const preview = panel.locator('.poster-image img')
  await expect(preview).toHaveAttribute('alt', /Including reviews/)
  await expect(preview).toHaveAttribute('alt', /Jay|Maya|Finn/)
  await expect
    .poll(() => preview.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight]))
    .toEqual([1080, 1350])
  await panel.getByRole('switch', { name: 'Names and avatars' }).click()
  await expect(preview).toHaveAttribute('alt', /Player 1/)
  await expect(preview).not.toHaveAttribute('alt', /Jay|Maya|Finn|Ruby|Liv|Nico|Max|Zoe/)
  await expect(btn(panel, 'Save card')).toBeEnabled()
  await page.locator('.verified-filter').click()
  await expect(totals).toContainText('96')
  await expect(preview).not.toHaveAttribute('alt', /Including reviews/)
  await page.getByLabel('Monthly measure').selectOption('wins')
  await expect(page.locator('.month-ledger')).toContainText('By month')
  await btn(section(page, 'Stats view'), 'Records').click()
  await expect(page.locator('.match-records')).toBeVisible()
  await expect(page.locator('.spotlight-games')).toBeVisible()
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
  await btn(page.locator('.tab-bar'), 'Home').click()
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
  const rider = page.locator('.run-watch [data-form-player]').first()
  await expect(rider).toBeVisible()
  await rider.click()
  await expect(page.locator('.player-splits')).toBeVisible()
  if (info.project.name === 'desktop') {
    await btn(page.locator('.tab-bar'), 'Home').click()
    await page.locator('.leader .rank-row[data-form-player=p0]').hover()
    const hint = page.locator('.form-hint')
    await expect(hint).toContainText('Recent form')
    await page.keyboard.press('Escape')
    await expect(hint).toBeHidden()
  }
})
test('a first visit is quiet and one or more new awards show once on this browser', async ({ page }) => {
  await page.goto('/#demo')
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
  await page.locator('.run-watch [data-form-player]').first().click()
  const card = page.locator('.score-splits')
  const row = card.locator('.score-split')
  await expect(row).toHaveCount(7)
  const first = card.getByRole('button', { name: /Opening sets won/ })
  await expect(first).toContainText(/\d+ \/ \d+/)
  await first.click()
  await expect(first).toHaveAttribute('aria-expanded', 'true')
  await expect(card.locator('.result').first()).toBeVisible()
  const tie = card.getByRole('button', { name: /Tie-breaks won/ })
  await tie.click()
  await expect(tie).toHaveAttribute('aria-expanded', 'true')
  await expect(first).toHaveAttribute('aria-expanded', 'false')
  await expect(tie).toBeInViewport({ ratio: 0.95 })
  await expect(card.locator('.result').first()).toBeInViewport({ ratio: 0.95 })
  expect(await card.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(1)
  await tie.click()
  await expect(card.locator('.split-results')).toHaveCount(0)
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
