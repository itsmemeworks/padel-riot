import { test, expect } from '@playwright/test'

test('one tap fills every legal normal set in either direction without moving the next set', async ({
  page,
}) => {
  await page.goto('/#demo/match/score')
  const rows = page.locator('.set-edit')
  const buttons = rows.first().locator('.quick-sets button')
  await expect(buttons).toHaveCount(14, { timeout: 5000 })
  for (const margin of [0, 1, 2, 3, 4, 5, 6]) {
    const high = margin < 5 ? 6 : 7
    for (const [a, b] of [
      [high, margin],
      [margin, high],
    ]) {
      const shortcut = page.getByRole('button', { name: 'Set 1 ' + a + '–' + b, exact: true })
      await shortcut.click()
      await expect(shortcut).toHaveAttribute('aria-pressed', 'true')
      await expect(rows.first().locator('[aria-pressed=true]')).toHaveCount(1)
      await expect(page.getByLabel('Set 1 A', { exact: true })).toHaveValue(String(a))
      await expect(page.getByLabel('Set 1 B', { exact: true })).toHaveValue(String(b))
    }
  }
  await expect(page.getByLabel('Set 2 A', { exact: true })).toHaveValue('0')
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    const bad = await buttons.evaluateAll((nodes) =>
      nodes
        .filter((n) => {
          const r = n.getBoundingClientRect()
          return (
            r.width < 44 ||
            r.height < 44 ||
            r.left < 0 ||
            r.right > window.innerWidth ||
            n.clientWidth < n.scrollWidth
          )
        })
        .map((n) => n.textContent),
    )
    expect(bad, 'width ' + width).toEqual([])
  }
  await page.getByRole('button', { name: 'Add set' }).click()
  await expect(rows.nth(2).locator('.quick-sets button')).toHaveCount(14)
  await page.getByRole('switch', { name: /Match tie-break/ }).click()
  await expect(rows.nth(2).locator('.quick-sets button')).toHaveCount(0)
  await expect(rows.nth(1).locator('.quick-sets button')).toHaveCount(14)
})

test('both set shortcuts lead straight to Send above the tabs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/match/score')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const inReach = (name: string) =>
    button(name).evaluate((el) => {
      const rect = el.getBoundingClientRect()
      const tabs = document.querySelector('.tab-bar')!.getBoundingClientRect()
      return (
        rect.bottom <= tabs.top &&
        rect.top >= 0 &&
        el.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2))
      )
    })
  await button('Set 1 6–1').click()
  await expect.poll(() => inReach('Set 2 7–6'), { timeout: 2000 }).toBe(true)
  await button('Set 2 7–6').click()
  await expect.poll(() => inReach('Send for approval'), { timeout: 2000 }).toBe(true)
  await button('Send for approval').click()
  await expect(button('Suggest a different score')).toBeVisible()
})
