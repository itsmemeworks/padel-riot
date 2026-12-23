import { test, expect } from '@playwright/test'

test('the decisive vote gives each player one result and an explicit share preview', async ({
  page,
}) => {
  await page.goto('/#demo/match/review')
  await page.getByRole('button', { name: 'Approve score', exact: true }).click()
  const result = page.getByRole('dialog', { name: 'Score confirmed' })
  await expect(result).toBeVisible()
  await expect(result).toContainText('Maya')
  await expect(result).toContainText('6–1')
  await expect(result.getByRole('button', { name: 'Send it to the group chat' })).toBeVisible()
  await result.getByRole('button', { name: 'Send it to the group chat' }).click()
  await expect(page.locator('.result-share')).toBeVisible()
  expect(await page.locator('.toast').count()).toBe(0)
  await page.reload()
  await expect(page.locator('.result-share')).toBeVisible()
  await expect(result).toHaveCount(0)
  await page.evaluate(() => {
    const current = JSON.parse(localStorage.getItem('riot:demo-v1')!)
    current.board.me = 'p1'
    localStorage.setItem('riot:demo-v1', JSON.stringify(current))
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo')
  await page.reload()
  await expect(result).toBeVisible()
  await expect(result).toContainText('Straight back on the group chat')
  await expect
    .poll(() =>
      result.evaluate(
        (el) =>
          el.getAnimations({ subtree: true }).filter((a) => Number(a.effect?.getTiming().duration) > 1)
            .length,
      ),
    )
    .toBe(0)
  await result.getByRole('button', { name: 'Close' }).click()
  await expect(result).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.club-header')).toBeVisible()
  await expect(result).toHaveCount(0)
})
