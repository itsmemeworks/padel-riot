import { expect, test } from '@playwright/test'

test('a local demo starts at the six things to try and never sends a move or visit', async ({
  page,
}) => {
  const writes: string[] = []
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) writes.push(r.method())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo')
  const intro = page.getByRole('heading', { name: 'Borrow our mates.' })
  await expect(intro).toBeVisible()
  await expect(page.locator('.demo-things button')).toHaveCount(6)
  const strip = page.locator('.demo-bar')
  await expect(strip).toContainText('Demo. You’re Maya.')
  await strip.getByRole('button', { name: 'Change' }).click()
  const menu = page.getByRole('dialog', { name: 'Change the demo' })
  await menu.getByRole('button', { name: 'Play as Finn' }).click()
  await expect(strip).toContainText('Demo. You’re Finn.')
  await strip.getByRole('button', { name: 'Change' }).click()
  for (let i = 0; i < 4; i++) await menu.getByRole('button', { name: 'One more' }).click()
  await menu.getByText('Start again with 12 of you').click()
  const reset = page.getByRole('dialog', { name: 'Start the demo again?' })
  await reset.getByText('Keep playing').click()
  await expect(menu.getByRole('button', { name: 'Play as Finn' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await menu.getByText('Start again with 12 of you').click()
  await reset.getByRole('button', { name: 'Start again', exact: true }).click()
  await expect(strip).toContainText('Demo. You’re Finn.')
  await strip.getByRole('button', { name: 'Change' }).click()
  await expect(menu.locator('[aria-pressed]')).toHaveCount(12)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Find out who’s carrying who/ }).click()
  await expect(page).toHaveURL(/#demo\/stats\/carry$/)
  await expect(strip).toContainText('Demo. You’re Finn.')
  await strip.getByRole('button', { name: 'Leave' }).click()
  const leave = page.getByRole('dialog', { name: 'Seen enough?' })
  await expect(leave.getByRole('link', { name: 'Start a squad' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/#demo\/stats\/carry$/)
  await expect(strip.getByRole('button', { name: 'Leave' })).toBeFocused()
  await strip.getByRole('button', { name: 'Leave' }).click()
  await leave.getByRole('link', { name: 'Just leave' }).click()
  await expect(page).toHaveURL(/#app$/)
  expect(writes.filter((m) => m !== 'GET')).toEqual([])
})
test('the two demo draws are local, recorded once and replay from the same result', async ({ page }) => {
  const writes: string[] = []
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) writes.push(r.method())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo')
  for (const action of [/Draw the teams/, /Pick who sits out/]) {
    const play = page.locator('.demo-things').getByRole('button', { name: action })
    await play.click()
    const show = page.locator('dialog[open]').last()
    await expect(show).toBeVisible()
    const saved = await page.evaluate(() => localStorage.getItem('riot:demo-v1'))
    expect(saved).toContain('practice-')
    await page.keyboard.press('Escape')
    await expect(show).toHaveCount(0)
    await play.click()
    await expect(show).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('riot:demo-v1'))).toBe(saved)
    await page.keyboard.press('Escape')
  }
  expect(writes).toEqual([])
})
