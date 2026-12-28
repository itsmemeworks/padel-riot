import { expect, test } from '@playwright/test'
import { contrast, picture } from './readability'

const editions = {
  de: {
    steps: ['Mini-Pokal starten', 'Starten und alle informieren', 'Saison beenden', 'Pokalstand teilen'],
    labels: ['Vereinsfarben', 'Nacht', 'Quadrat, Top 5', 'Hochformat, alle'],
  },
  fi: {
    steps: ['Aloita minicup', 'Aloita ja ilmoita kaikille', 'Päätä kausi', 'Jaa cupin tilanne'],
    labels: ['Värit', 'Yö', 'Neliö, 5 parasta', 'Pysty, kaikki'],
  },
}

for (const [lang, { steps, labels }] of Object.entries(editions)) {
  test('the Cup picture choices keep full words at double text size in ' + lang, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?lang=' + lang + '#demo/cups/start')
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
    await page.evaluate(() =>
      document.documentElement.style.setProperty('font-size', '200%', 'important'),
    )
    for (const name of steps) await page.getByRole('button', { name, exact: true }).click()
    const toast = page.locator('.one-message .toast')
    if (await toast.isVisible()) await toast.press('Enter')
    await expect(toast).toHaveCount(0)
    const choices = page.locator('.poster-tools fieldset button')
    await expect(choices).toHaveText(labels)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      for (const choice of await choices.all()) {
        const result = await choice.evaluate((el) => {
          const range = document.createRange()
          const words = el.firstChild!
          const broken = [...words.textContent!.matchAll(/\S+/gu)].filter((m) => {
            range.setStart(words, m.index!)
            range.setEnd(words, m.index! + m[0].length)
            return range.getClientRects().length !== 1
          })
          const r = el.getBoundingClientRect()
          return {
            split: broken.map((word) => word[0]),
            fontSize: parseFloat(getComputedStyle(el).fontSize),
            height: r.height,
            fits: r.left >= 0 && r.right <= innerWidth && el.scrollWidth <= el.clientWidth,
          }
        })
        expect.soft(result.split).toEqual([])
        expect(result.fontSize).toBeCloseTo(30.4)
        expect(result.height).toBeGreaterThanOrEqual(44)
        expect(result.fits).toBe(true)
        expect(await contrast(choice)).toBeGreaterThanOrEqual(4.5)
      }
      const target = choices.first()
      await target.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await expect(target).toBeInViewport({ ratio: 1 })
      await picture(page, 'cup-options-' + lang + '-' + colorScheme)
    }
    await choices.last().press('Space')
    await expect(choices.last()).toBeFocused()
    await expect(choices.last()).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.poster-art img')).toHaveAttribute('height', '1920')
  })
}
