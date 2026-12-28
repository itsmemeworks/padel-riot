import { expect, test } from '@playwright/test'
import { examples } from '../shared/demo'
import { picture } from './readability'

for (const motion of ['reduce', 'no-preference'] as const) {
  test('a lower lane keeps its position while pressed, ' + motion, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ reducedMotion: motion })
    await page.goto('/?lang=en#demo/stats')
    const lane = page.locator('.lane:nth-child(n+4)[aria-pressed="false"]').first()
    await expect(lane).toBeVisible()
    const name = (await lane.locator('.lane-meter b').textContent())!
    const all = page.locator('.lane')
    const index = await lane.evaluate((el) => [...el.parentElement!.children].indexOf(el))
    const player = all.nth(index)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await player.scrollIntoViewIfNeeded()
    const center = () =>
      player.evaluate(async (el) => {
        // A press can interrupt the hover transition. Measure the final position in either case.
        await Promise.allSettled(el.getAnimations().map((a) => a.finished))
        const rect = el.getBoundingClientRect()
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
      })
    const start = await center()
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    const held = await center()
    const owns = await player.evaluate(
      (el, point) => document.elementFromPoint(point.x, point.y)?.closest('button') === el,
      start,
    )
    await picture(page, 'lane-held-' + motion)
    await page.mouse.up()
    expect.soft(Math.abs(held.y - start.y)).toBeLessThan(1)
    expect(owns).toBe(true)
    await expect(player).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.q-report h2')).toHaveText(name)
  })

  test('a lower lane opens that player on a narrow screen, ' + motion, async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: motion })
    await page.goto('/?lang=en#demo/stats')
    const row = page.locator('.lane:nth-child(n+4)[aria-pressed="false"]').first()
    await expect(row).toBeVisible()
    const name = await row.locator('.lane-meter b').textContent()
    const player = examples.find((p) => p.name === name)!
    if (info.project.use.hasTouch) await row.tap()
    else await row.click()
    await expect(page).toHaveURL(new RegExp('#demo/player/' + player.id + '$'))
  })
}
