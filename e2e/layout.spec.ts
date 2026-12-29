import { minimumText, paint } from '../src/design'
import { test, expect, type Page } from '@playwright/test'
import { createRequire } from 'node:module'
const local = createRequire(import.meta.url)
const paths = [
  'demo',
  'demo/home',
  'demo/account',
  'demo/account/profile',
  'demo/admin/members',
  'demo/admin',
  'demo/style',
  'demo/devices',
  'demo/invite',
  'demo/book',
  'demo/history',
  'demo/matches',
  'demo/matches/results',
  'demo/achievements/p0',
  'demo/stats',
  'demo/stats/pairs',
  'demo/stats/records',
  'demo/stats/picks',
  'demo/wrapped',
  'demo/match/next',
  'demo/match/score',
  'demo/match/predict',
  'demo/chat/next',
  'demo/cups',
  'demo/squad',
  'demo/start',
  'create',
  'install',
  'app',
  'top',
]
test('installed apps use the same launch colour as the page', async ({ request }) => {
  const response = await request.get('/riot.webmanifest')
  expect(response.ok()).toBe(true)
  expect(await response.json()).toMatchObject({
    theme_color: paint.launch,
    background_color: paint.launch,
  })
})

async function open(page: Page, path: string) {
  await page.goto('/#' + path)
  await page
    .locator(
      path === 'install'
        ? '.own-setup .door-flow'
        : path === 'top'
          ? '.site-nav'
          : path.startsWith('demo')
            ? '.app-section:visible, .tour-flow:visible, .door-flow:visible, [role=dialog]:visible, dialog[open]'
            : path === 'create'
              ? '.door-form'
              : '.entry-card form, .door, .gate, main h1',
    )
    .first()
    .waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
}
test('compact and split screens stay within the viewport, including long nicknames', async ({
  page,
}, info) => {
  test.setTimeout(155000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'demo/account/profile')
  await page.locator('.account-view input[name=name]').fill('ExtraLongPlayerName101')
  await page.getByRole('button', { name: 'Save your card' }).click()
  await expect(page.locator('.account-view')).toBeVisible()
  // Court names stay short even when a full name is at the limit.
  await expect(page.locator('.demo-as')).toContainText('Demo. You’re Maya.')
  const issues: string[] = []
  for (const path of paths) {
    await open(page, path)
    const widths = info.project.name === 'mobile' ? [320, 390, 430] : [743, 835, 920, 1072, 1440]
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 })
      const result = await page.evaluate(async (minimum) => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        const rects = [
          ...document.querySelectorAll<HTMLElement>(
            '.app .card,.app .sel,.app label,.app .seg button,.app .person-row,.app .rank-row,.app .toolbar,.app .sort-row,.app .btn,.app .button-row,.app .fields,.app .tab-bar,.app .quick-sets,.app .player-title,.app .score-inputs,.app .versus,.app .card-head,.app .form-line,.app .target-strip,.app .page-title,.site .cta,.site .site-nav,.site .sample-controls,.site .seg,.duel-table,.fight-head,.matrix-note,.grid-switch,.sprint-row,.race-top,.race-meta,.star-line,.spot-head,.spot-numbers,.race-foot,.site .story-nav',
          ),
        ]
        const bad = rects
          .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
          .map((el) =>
            [el.className, el.innerText.slice(0, 20), el.clientWidth, el.scrollWidth].join('|'),
          )
        for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
          const text = Array.from(el.childNodes).some(
            (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
          )
          if (!text || !el.offsetWidth || !el.offsetHeight || el.closest('svg,[hidden]')) continue
          const css = getComputedStyle(el)
          if (
            css.visibility === 'visible' &&
            css.opacity !== '0' &&
            Number.parseFloat(css.fontSize) < minimum
          )
            bad.push(el.tagName + ' ' + el.className + ' at ' + css.fontSize)
        }
        const size = document.documentElement.scrollWidth
        if (size > innerWidth + 1) bad.unshift('page ' + size)
        return bad
      }, minimumText)
      if (result.length) issues.push(path + ' @' + width + ' ' + result.slice(0, 5).join(' + '))
    }
  }
  expect(issues).toEqual([])
})
test('keyboard names, contrast and semantic checks', async ({ page }) => {
  test.setTimeout(135000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const hits: string[] = []
  for (const path of paths) {
    await open(page, path)
    // Wait for the year book to finish before sampling contrast.
    if (path === 'demo/wrapped') await expect(page.locator('.play-year')).toBeEnabled()
    if (!(await page.evaluate(() => !!(window as any).axe)))
      await page
        .addScriptTag({
          content: local('node:fs').readFileSync(local.resolve('axe-core/axe.min.js'), 'utf8'),
        })
        .catch(async () => {
          // The production CSP blocks inline scripts. Run the scanner in the test context.
          await page.evaluate(
            local('node:fs').readFileSync(local.resolve('axe-core/axe.min.js'), 'utf8'),
          )
        })
    if (!(await page.evaluate(() => !!(window as any).axe)))
      await page.evaluate(local('node:fs').readFileSync(local.resolve('axe-core/axe.min.js'), 'utf8'))
    const found = await page.evaluate(async () => {
      const result = await (window as any).axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
        },
      })
      return result.violations.flatMap((v: any) =>
        v.nodes.map((n: any) => [v.id, n.target.join(), n.failureSummary].join(' · ')),
      )
    })
    hits.push(...found.map((hit: string) => path + ' · ' + hit))
  }
  expect(hits).toEqual([])
})

test('opening buttons keep their visible names when only icons fit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const code of ['en', 'es', 'it', 'pt', 'fr', 'nl', 'de', 'sv', 'da', 'fi']) {
    await page.setViewportSize({ width: 1080, height: 820 })
    await page.goto('/?lang=' + code + '#app')
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + code, 'i'))
    const buttons = page.locator('.opening-top .door-tools > button')
    await expect(buttons).toHaveCount(2)
    const names = []
    for (const control of await buttons.all()) {
      const label = control.locator('span')
      await expect(label).toBeVisible()
      const visible = (await label.innerText()).trim()
      expect(visible.length).toBeGreaterThan(0)
      const name = await control.getAttribute('aria-label')
      expect.soft(name, code).toContain(visible)
      await expect(control).toHaveAccessibleName(name!)
      names.push(name!)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    for (const [i, name] of names.entries()) {
      await expect(buttons.nth(i).locator('span')).toBeHidden()
      await expect(buttons.nth(i)).toHaveAccessibleName(name)
    }
  }
})

test('spoken names include the visible labels on both draws and in every compact language', async ({
  page,
}) => {
  test.setTimeout(130000)
  await page.setViewportSize({ width: 320, height: 710 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const axe = local('node:fs').readFileSync(local.resolve('axe-core/axe.min.js'), 'utf8')
  async function audit(label: string) {
    if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(axe)
    const bad = await page.evaluate(async () =>
      (
        await (window as any).axe.run(document, {
          runOnly: { type: 'rule', values: ['label-content-name-mismatch'] },
        })
      ).violations.flatMap((v: any) => v.nodes.map((n: any) => n.target.join())),
    )
    expect(bad, label).toEqual([])
  }
  for (const code of ['en', 'es', 'it', 'pt', 'fr', 'nl', 'de', 'sv', 'da', 'fi']) {
    await page.goto('/?lang=' + code + '#demo/home')
    await expect(page.locator('.tab-bar:visible button')).toHaveCount(5)
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + code, 'i'))
    await audit(code)
  }
  await page.goto('/?lang=en#draw')
  for (const [pick, title] of [
    ['Draw sit-out', 'Line-up draw'],
    ['Draw teams', 'Team draw'],
  ]) {
    if (pick === 'Draw teams')
      await page.getByRole('button', { name: 'Who plays with who?', exact: true }).click()
    else await page.getByRole('button', { name: 'Play the draw', exact: true }).click()
    if (pick === 'Draw teams') await page.getByRole('button', { name: pick, exact: true }).click()
    const dialog = page.getByRole('dialog', { name: title })
    await expect(dialog).toBeVisible()
    await audit(title)
    await dialog.getByRole('button', { name: 'Close draw' }).click()
    await expect(dialog).toHaveCount(0)
  }
})

test('list highlights leave breathing room on both sides and line up with dividers', async ({
  page,
}, info) => {
  const desktop = info.project.name === 'desktop'
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const theme of ['0', '1']) {
    await page.addInitScript((value) => localStorage.setItem('riot:dark', value), theme)
    await page.goto('/')
    await open(page, 'demo/admin/members')
    const choices = page.locator('.member-controls .member-choice:not([aria-pressed=true])')
    const row = choices.first()
    await expect(row).toBeVisible()
    const metrics = await row.evaluate((el) => {
      const rect = el.getBoundingClientRect(),
        avatar = el.querySelector('.avatar')!.getBoundingClientRect()
      const css = getComputedStyle(el)
      const next = el.nextElementSibling!.getBoundingClientRect()
      return {
        left: avatar.left - rect.left,
        right: parseFloat(css.paddingRight),
        radius: css.borderRadius,
        align: rect.left - next.left,
        room: rect.height - avatar.height,
      }
    })
    expect(metrics.left).toBeGreaterThanOrEqual(8)
    expect(metrics.right).toBeGreaterThanOrEqual(8)
    expect(metrics.radius).toBe('0px')
    expect(metrics.align).toBe(0)
    expect(metrics.room).toBeGreaterThanOrEqual(16)
    if (desktop) {
      const colour = await row.evaluate((el) => getComputedStyle(el).backgroundColor)
      await row.hover()
      await expect(row).not.toHaveCSS('background-color', colour)
      await page.mouse.move(1, 1)
      await row.focus()
      await page.keyboard.press('Tab')
      const other = choices.nth(1)
      await expect(other).toBeFocused()
      await expect(other).toHaveCSS('outline-style', 'solid')
      await expect(other).toHaveCSS('border-radius', '0px')
    }
    if (!desktop) {
      await row.tap()
      await expect(page).toHaveURL(/#demo\/admin\/members\//)
      await expect(page.getByRole('dialog', { name: 'Members' })).toBeVisible()
      await page.keyboard.press('Escape')
    }
    await open(page, 'demo/squad')
    for (const variant of ['Wrapped', 'Badges']) {
      const card = page.locator('.club-tiles button').filter({ hasText: variant })
      await expect(card).toBeVisible()
      await expect(card).toHaveCSS('background-image', 'none')
      if (desktop) await card.hover()
      await expect(card).toHaveCSS('transform', 'none')
    }
    await open(page, 'demo/account')
    const links = page.locator('.setting-nav .setting-line')
    await expect(links.first()).toBeVisible()
    expect(
      await links.evaluateAll((rows) =>
        rows.every((r) => {
          const icon = r.querySelector('svg')?.getBoundingClientRect()
          return (
            !!icon &&
            icon.left - r.getBoundingClientRect().left >= 8 &&
            getComputedStyle(r).borderRadius === '0px'
          )
        }),
      ),
    ).toBeTruthy()
  }
  if (desktop) {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await open(page, 'demo/squad')
    const deck = page.locator('.club-tiles button').first()
    await deck.hover()
    await expect(deck).not.toHaveCSS('transform', 'none')
  }
})

test('Cup standings, forecasts, personal picks and awards have readable labels and contrast', async ({
  page,
}) => {
  test.setTimeout(95000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const axe = local('node:fs').readFileSync(local.resolve('axe-core/axe.min.js'), 'utf8')
  const hits: string[] = []
  async function check(state: string) {
    if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(axe)
    const issues = await page.evaluate(async () => {
      const r = await (window as any).axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
        },
      })
      return r.violations.flatMap((v: any) =>
        v.nodes.map((n: any) => [v.id, n.target.join(), n.failureSummary].join(' · ')),
      )
    })
    hits.push(...issues.map((issue: string) => state + ' · ' + issue))
  }
  await open(page, 'demo/cups/start')
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).first().click()
  await tap('Start a Mini Cup')
  await tap('Start it and tell everyone')
  const board = page.locator('.season-board')
  await expect(board).toContainText('0 of 8 played')
  await check('Season starts')
  await tap('Play one round')
  await expect(board).toContainText('1 of 8 played')
  const player = page.locator('.demo-ribbon')
  const ink = await player.evaluate((s) => [
    getComputedStyle(s).color,
    getComputedStyle(s).backgroundColor,
  ])
  const luminance = (rgb: string) =>
    rgb
      .match(/\d+/g)!
      .slice(0, 3)
      .reduce((l, x, i) => {
        const n = Number(x) / 255
        return (
          l + (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]
        )
      }, 0)
  const [dim, bright] = ink.map(luminance).sort((a, b) => a - b)
  expect.soft((bright + 0.05) / (dim + 0.05)).toBeGreaterThanOrEqual(4.5)
  await page.locator('button[data-cup=whatif]:visible').first().click()
  await tap('Draw')
  await expect(board).toContainText('Not real')
  await check('First fixture')
  if (await page.getByRole('button', { name: 'Tie-breaks', exact: true }).isVisible()) {
    await tap('Tie-breaks')
    await check('Tie-breaks')
  }
  await tap('Back')
  await tap('Finish season')
  await expect(board).toContainText('8 of 8 played')
  await check('Final standings')
  await tap('Cup predictions')
  await expect(page.locator('.my-calls .call-line').nth(1)).toBeVisible()
  await check('Predictions')
  await tap('Back')
  await page.evaluate(() => localStorage.setItem('riot:dark', '1'))
  await page.reload()
  await expect(board).toContainText('8 of 8 played')
  await check('Final standings in dark mode')
  await tap('Champions')
  await expect(page.locator('.champion-board')).toBeVisible()
  await check('Champions')
  await tap('Now the awards')
  await expect(page.locator('.prize-focus')).toBeVisible()
  await check('Season awards')
  expect(hits).toEqual([])
})
