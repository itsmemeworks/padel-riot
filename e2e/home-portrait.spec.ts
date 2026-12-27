import { expect, test } from '@playwright/test'
import { contrast, picture } from './readability'

test('Home keeps the court full width on a portrait tablet and changes camera on resize', async ({
  page,
}) => {
  await page.goto('/#demo/home')
  const plate = page.locator('.home-game .court-plate')
  await expect(plate).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [820, 1090],
    [1440, 900],
    [390, 844],
    [820, 1090],
  ]) {
    await page.setViewportSize({ width, height })
    const small = width === 390
    const wide = width === 1440
    await expect(page.locator('.night-home .night-shout')).toHaveCSS(
      'font-size',
      small ? '52px' : wide ? '84px' : '88px',
    )
    const w = await plate.evaluate((img) => img.getBoundingClientRect().width)
    if (wide) {
      expect(w).toBeLessThan(width / 2)
      await expect(page.locator('.home-stage .chat-room')).toBeVisible()
    } else {
      expect(w).toBeGreaterThan(width * 0.87)
      await expect(page.locator('.home-stage .chat-room')).toHaveCount(0)
    }
    await expect(plate).toHaveAttribute('src', small ? /\/side-/ : /\/corner-/)
    await expect(page.locator('.home-rivals')).toHaveCount(1)
    await expect(page.locator('.home-league')).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    if (!small && !wide) {
      const reply = page.locator('.home-game button.btn').first()
      await expect(reply).toBeVisible()
      expect((await reply.boundingBox())!.width).toBeLessThanOrEqual(520)
      const row = page.locator('.turns')
      await expect(row).toBeVisible()
      expect((await row.boundingBox())!.width).toBeGreaterThan(width * 0.87)
      expect((await row.boundingBox())!.y).toBeGreaterThan((await reply.boundingBox())!.y)
    }
  }
})

test('Home ends with a readable greeting and four rounded corners in both themes', async ({ page }) => {
  await page.goto('/#demo/home')
  const card = page.locator('.squad-greeting')
  await expect(card).toBeVisible()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await card.scrollIntoViewIfNeeded()
    await expect(card).toBeInViewport({ ratio: 1 })
    await picture(page, 'greeting-' + colorScheme)
    const corners = await card.evaluate((el) => {
      const s = getComputedStyle(el)
      return [
        s.borderTopLeftRadius,
        s.borderTopRightRadius,
        s.borderBottomRightRadius,
        s.borderBottomLeftRadius,
      ].map(parseFloat)
    })
    const title = await contrast(card.locator('b'))
    const line = await contrast(card.locator('small'))
    console.log('Home greeting', colorScheme, { corners, title, line })
    expect.soft(title).toBeGreaterThanOrEqual(4.5)
    expect.soft(line).toBeGreaterThanOrEqual(4.5)
    expect.soft(Math.min(...corners)).toBeGreaterThan(0)
    expect.soft(new Set(corners).size).toBe(1)
  }
})

test('The Stats tile leaves the Wrapped count to the player’s actual edition', async ({ page }) => {
  await page.goto('/#demo/stats')
  const tile = page.locator('.q-gift')
  await tile.scrollIntoViewIfNeeded()
  await expect(tile).toBeVisible()
  await picture(page, 'wrapped-tile')
  await expect.soft(tile).toContainText('Your year in numbers.')
  await expect.soft(tile).not.toContainText(/eleven|\d+ facts/i)
  await tile.click()
  await expect(page.locator('.play-year')).toBeVisible()
  await picture(page, 'wrapped-edition')
})
