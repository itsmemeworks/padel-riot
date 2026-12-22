import { test, expect, type Page } from '@playwright/test'
import { createRequire } from 'node:module'
const local = createRequire(import.meta.url)
const paths = [
  'demo',
  'demo/settings',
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
async function open(page: Page, path: string) {
  await page.goto('/#' + path)
  await page
    .locator(
      path === 'install'
        ? '.install-page'
        : path === 'top'
          ? '.site-nav'
          : path.startsWith('demo')
            ? '.app-section'
            : '.entry-card form',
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
  await open(page, 'demo/settings')
  await page.getByLabel('Nickname', { exact: true }).fill('ExtraLongPlayerName101')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Profile saved')).toBeVisible()
  const issues: string[] = []
  for (const path of paths) {
    await open(page, path)
    const widths = info.project.name === 'mobile' ? [320, 390, 430] : [743, 835, 920, 1072, 1440]
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 })
      const result = await page.evaluate(async () => {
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
        const size = document.documentElement.scrollWidth
        if (size > innerWidth + 1) bad.unshift('page ' + size)
        return bad
      })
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
    // Wait for both the canvas and the enabled controls before sampling contrast.
    if (path === 'demo/wrapped')
      await expect(page.getByRole('button', { name: 'Save card' })).toBeEnabled()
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
    await page.goto('/?lang=' + code + '#demo')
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
