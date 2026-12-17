import { test, expect } from '@playwright/test'

test('a stalled animation still reveals the locked four, with a real pause and replay', async ({
  page,
}) => {
  await page.clock.install()
  await page.goto('/')
  const start = page.getByRole('button', { name: 'Play the draw', exact: true })
  await expect(start).toBeVisible()
  // Background WebKit pages can stop receiving animation frames entirely.
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0
  })
  await start.evaluate((button: HTMLButtonElement) => button.click())
  const dialog = page.getByRole('dialog', { name: 'Line-up draw' })
  const press = async (name: string) =>
    dialog.getByRole('button', { name, exact: true }).evaluate((el: HTMLButtonElement) => el.click())
  const four = dialog.locator('.draw-who.landed b')
  await press('Pause draw')
  await expect(dialog.getByLabel('Resume draw')).toBeVisible()
  await page.clock.fastForward(15000)
  await expect(four).toHaveCount(0)
  await press('Resume draw')
  await expect(dialog.getByLabel('Pause draw')).toBeVisible()
  await page.clock.fastForward(15000)
  await expect(four).toHaveCount(4, { timeout: 2000 })
  const names = await four.allTextContents()
  await press('Replay')
  await expect(four).toHaveCount(0)
  await page.clock.fastForward(15000)
  await expect(four).toHaveText(names, { timeout: 2000 })
})
