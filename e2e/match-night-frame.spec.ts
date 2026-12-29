import { test, expect } from '@playwright/test'
import { contrast, picture } from './readability'

test('the production stylesheet blurs text behind the phone tabs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#demo/stats')
  const bar = page.locator('.tab-bar')
  await expect(bar).toBeVisible()
  const styles = await page
    .locator('link[rel=stylesheet]')
    .evaluateAll((links) =>
      links
        .map((n) => (n as HTMLLinkElement).href)
        .filter((url) => new URL(url).origin === location.origin),
    )
  const sheets = await Promise.all(styles.map(async (url) => (await page.request.get(url)).text()))
  const rules = sheets.join('\n').match(/\.tab-bar\s*\{[^}]*\}/g) ?? []
  expect
    .soft(
      rules.some((rule) => /(?:[;{])\s*backdrop-filter:\s*blur\(24px\)/.test(rule)),
      rules.join('\n'),
    )
    .toBeTruthy()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    const theme = colorScheme === 'light' ? /\bday\b/ : /^(?!.*\bday\b)/
    await expect(page.locator('.app.club')).toHaveClass(theme)
    await bar.evaluate(async (node) => {
      const transitions = node.getAnimations({ subtree: true }).filter((a) => 'transitionProperty' in a)
      await Promise.allSettled(transitions.map((a) => a.finished))
    })
    await expect(bar.locator('[aria-current=page]')).toContainText('Stats')
    for (const button of await bar.locator('button').all()) {
      expect.soft(await contrast(button), colorScheme).toBeGreaterThanOrEqual(4.5)
    }
    await page
      .locator('.q-suggestions')
      .evaluate((node) => window.scrollBy(0, node.getBoundingClientRect().top - innerHeight + 78))
    await picture(page, 'glass-' + colorScheme)
    expect.soft(await bar.evaluate((node) => getComputedStyle(node).backdropFilter)).toBe('blur(24px)')
  }
  await page.setViewportSize({ width: 820, height: 1180 })
  await expect(bar).toHaveCSS('backdrop-filter', 'none')
})

test('the five tabs keep their own place and pressing the current tab returns to the top', async ({
  page,
}) => {
  await page.goto('/#demo/stats')
  const rail = await page.evaluate(() => matchMedia('(min-width: 1100px)').matches)
  const bar = page.locator('.tab-bar')
  const tab = (id: number) => bar.locator('[data-key="' + id + '"]')
  await expect(tab(4)).toHaveAttribute('aria-current', 'page')
  await page.locator('main h1:visible').first().waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    window.scrollTo(0, 190)
  })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(80)
  const y = await page.evaluate(() => window.scrollY)
  if (rail) await page.keyboard.press('2')
  else await tab(2).click()
  await expect(tab(2)).toHaveAttribute('aria-current', 'page')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  if (rail) await page.keyboard.press('4')
  else await tab(4).click()
  await expect(tab(4)).toHaveAttribute('aria-current', 'page')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y)
  await tab(4).click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test('only the desktop rail advertises the five number keys', async ({ page }) => {
  await page.goto('/#demo/stats')
  const bar = page.locator('.tab-bar')
  const selected = bar.locator('[aria-current=page]')
  const keys = bar.locator('button[aria-keyshortcuts]')
  await expect(selected).toHaveAttribute('data-key', '4')
  for (const width of [1099, 1100, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(keys).toHaveCount(width === 1100 ? 5 : 0)
    if (width === 1100) {
      for (let i = 1; i <= 5; i++) {
        await expect(keys.nth(i - 1)).toHaveAttribute('aria-keyshortcuts', String(i))
      }
      await page.keyboard.press('2')
      await expect(selected).toHaveAttribute('data-key', '2')
      await page.keyboard.press('4')
      await expect(selected).toHaveAttribute('data-key', '4')
    } else {
      await page.keyboard.press('2')
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)))
      await expect(selected).toHaveAttribute('data-key', '4')
    }
  }
})

for (const lang of ['fi', 'de'])
  test(
    '200% text leaves five named targets and an unbroken active label in ' + lang,
    async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 })
      await page.addInitScript((l) => localStorage.setItem('riot:language', l), lang)
      await page.goto('/#demo/stats')
      const tab = page.locator('.tab-bar [aria-current=page]')
      await expect(tab).toBeVisible()
      await page.evaluate(async () => {
        document.documentElement.style.setProperty('font-size', '200%', 'important')
        await document.fonts.ready
      })
      await picture(page, 'tabs-stats-' + lang)
      expect(await page.locator('html').getAttribute('lang')).toMatch(new RegExp('^' + lang))
      const ok = async () =>
        page.locator('.tab-bar button').evaluateAll(
          (btns) =>
            btns.length === 5 &&
            btns.every((b) => {
              const r = b.getBoundingClientRect(),
                labels = [...b.querySelectorAll('span')].filter((el) => el.offsetHeight)
              return (
                r.width >= 44 &&
                r.height >= 44 &&
                !!b.getAttribute('aria-label') &&
                (!b.hasAttribute('aria-current') || labels.length === 1) &&
                labels.every(
                  (el) =>
                    el.scrollWidth <= el.offsetWidth + 1 &&
                    el.offsetHeight < 2 * parseFloat(getComputedStyle(el).fontSize),
                )
              )
            }),
        )
      await expect.poll(ok, { timeout: 1500 }).toBe(true)
      await page.locator('.tab-bar [data-key="2"]').click()
      await expect(tab).toHaveAttribute('data-key', '2')
      await expect.poll(ok, { timeout: 1500 }).toBe(true)
      await expect(page.locator('main h1:visible').first()).toBeVisible()
      await picture(page, 'tabs-matches-' + lang)
      const choices = page.locator('.first-switch:visible button')
      const labels = lang === 'de' ? ['Demnächst', 'Ergebnisse'] : ['Tulossa', 'Tulokset']
      const check = async () => {
        await expect(choices).toHaveText(labels)
        const broken = await choices.evaluateAll((buttons) =>
          buttons.flatMap((button) => {
            const range = document.createRange()
            range.selectNodeContents(button)
            const lines = range.getClientRects()
            const r = button.getBoundingClientRect()
            const t = range.getBoundingClientRect()
            const offset = Math.abs(t.left + t.width / 2 - r.left - r.width / 2)
            return lines.length === 1 && offset <= 1.5 && t.width <= r.width && r.height >= 44
              ? []
              : [button.textContent]
          }),
        )
        expect.soft(broken, 'Unbroken and centred match choices').toEqual([])
      }
      await check()
      await choices.last().click()
      await expect(choices.last()).toHaveAttribute('aria-pressed', 'true')
      await check()
      await picture(page, 'tabs-results-' + lang)
      await page.evaluate(() => document.documentElement.style.removeProperty('font-size'))
      await check()
      const tops = await choices.evaluateAll((buttons) =>
        buttons.map((b) => b.getBoundingClientRect().top),
      )
      expect(tops[0]).toBe(tops[1])
    },
  )

test('the production stylesheet hides fine detail behind the tab labels in both themes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#demo/stats')
  const bar = page.locator('.tab-bar')
  await expect(bar).toBeVisible()
  // A software renderer can report a supported filter but skip it when
  // painting. Put high-contrast strokes in the scrolling layer and compare
  // the same pixels beside the bar, behind its icons and behind its labels.
  await page.addStyleTag({
    content: `
      .club .main-body::before {
        content: '';
        position: fixed;
        inset: auto 0 0;
        height: 220px;
        z-index: 12;
        pointer-events: none;
        background:
          linear-gradient(90deg, #000 25%, transparent 25% 75%, #fff 75%),
          repeating-linear-gradient(90deg, #000 0 4px, #fff 4px 8px);
      }
      .club .tab-bar button > * { visibility: hidden !important }
    `,
  })
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    const theme = colorScheme === 'light' ? /\bday\b/ : /^(?!.*\bday\b)/
    await expect(page.locator('.app.club')).toHaveClass(theme)
    const png = await page.screenshot({ scale: 'css', animations: 'disabled' })
    const levels = await bar.evaluate(async (node, data) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + data
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const box = node.getBoundingClientRect()
      function stroke(y: number) {
        const rgba = ctx.getImageData(116, Math.round(y), 96, 1).data
        let sum = 0
        for (let i = 1; i < rgba.length - 16; i += 4) sum += Math.abs(rgba[i] - rgba[i + 16])
        return sum / 92
      }
      return {
        outside: stroke(box.top - 24),
        // Keep the edge translucent even when the centre blocks fine strokes.
        edge:
          ctx.getImageData(img.width - 52, Math.round(box.top + 4), 1, 1).data[1] -
          ctx.getImageData(52, Math.round(box.top + 4), 1, 1).data[1],
        icons: stroke(box.top + 21),
        labels: stroke(box.bottom - 17),
      }
    }, png.toString('base64'))
    console.log(colorScheme, levels)
    expect.soft(levels.outside).toBeGreaterThan(230)
    expect.soft(levels.edge).toBeGreaterThan(16)
    expect.soft(levels.edge).toBeLessThan(64)
    expect.soft(levels.icons).toBeLessThan(8)
    expect.soft(levels.labels).toBeLessThan(8)
  }
})
