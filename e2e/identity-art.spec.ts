import { expect, test } from '@playwright/test'
import { makeDemo } from '../shared/demo'

test('the full wordmark responds to the header width and the chosen surface', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/#create')
  const area = page.locator('.setup-mast .brand')
  await expect(area).toBeVisible()
  const art = area.locator('img:visible')
  for (const theme of ['dark', 'light']) {
    await expect(art).toHaveCount(1)
    await expect(art).toHaveAttribute('src', '/wordmark-line-on-' + theme + '.svg')
    const ratio = await art.evaluate(async (i: HTMLImageElement) => {
      await i.decode()
      const r = i.getBoundingClientRect()
      return r.width / r.height
    })
    expect(ratio).toBeCloseTo(740.3 / 204, 1)
    if (theme === 'dark') await page.getByRole('button', { name: 'Light mode', exact: true }).click()
  }
  await page.setViewportSize({ width: 320, height: 760 })
  await expect(art).toHaveAttribute('src', '/racket-on-light.svg')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('an exported scorecard uses the supplied two-line artwork', async ({ page }) => {
  const match = makeDemo().group.games.find((g) => g.id.startsWith('demo-') && g.score)!
  await page.addInitScript(() => {
    const images: string[] = []
    Reflect.set(window, '__cardDraws', images)
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (
      this: CanvasRenderingContext2D,
      ...args: Parameters<typeof draw>
    ) {
      const image = args[0]
      if (image instanceof HTMLImageElement && image.src.endsWith('.svg'))
        images.push(image.src.split('/').pop() || '')
      return Reflect.apply(draw, this, args)
    } as typeof draw
  })
  await page.goto('/#demo/match/' + match.id)
  await page.getByRole('button', { name: 'Share result' }).click()
  await expect(page.locator('.card-art img')).toBeVisible()
  expect(await page.evaluate(() => Reflect.get(window, '__cardDraws'))).toContain(
    'wordmark-stacked-on-dark.svg',
  )
})
