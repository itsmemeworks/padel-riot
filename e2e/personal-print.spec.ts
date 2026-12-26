import { test, expect } from '@playwright/test'
test('the player poster prints the same position, percentage and run as the card, including the anonymous version', async ({
  page,
}) => {
  await page.goto('/#demo/player/p2')
  const stats = page.locator('.pass-figures')
  await expect(stats).toBeVisible()
  const place = await stats.locator('b').first().innerText()
  const wins = await stats.locator('b').nth(1).innerText()
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const sheet = page.getByRole('dialog'),
    image = sheet.locator('.q-print img')
  await expect(image).toBeVisible()
  for (const visible of [true, false]) {
    if (!visible) await sheet.getByRole('switch', { name: /Names/ }).click()
    await expect(image).toHaveAttribute('alt', visible ? /Jay/ : /Player 1/)
    const alt = await image.getAttribute('alt')
    expect(alt).toContain(place)
    expect(alt).toContain(wins)
    expect(alt).toContain('in the league')
    expect(alt).toMatch(/in a row|Best run|won and lost/)
    if (!visible) expect(alt).not.toContain('Jay')
  }
})

test('a medal is ready to send without visiting Wrapped and its palette fits in one row', async ({
  page,
}) => {
  await page.goto('/#demo/achievements/p0/0')
  await expect(page.locator('.medal-detail')).toBeVisible()
  if (page.viewportSize()!.width < 768)
    await page.getByRole('dialog').getByRole('button', { name: 'Show it off' }).click()
  else await page.getByRole('button', { name: 'Share', exact: true }).click()
  const poster = page.locator('dialog.q-picture')
  await expect(poster.locator('.q-print img')).toHaveAttribute('alt', /First serve/i)
  const choices = poster.getByRole('group', { name: 'Colour' }).getByRole('button')
  await expect(choices).toHaveCount(3)
  await expect
    .poll(() =>
      choices.evaluateAll((es) => {
        const y = es.map((e) => e.getBoundingClientRect().top)
        return Math.max(...y) - Math.min(...y)
      }),
    )
    .toBeLessThanOrEqual(1)
  await poster.getByRole('switch', { name: /Names/ }).click()
  await expect(poster.locator('.q-print img')).toHaveAttribute('alt', /Player 1/)
  await expect(poster.locator('.q-print img')).not.toHaveAttribute('alt', /Maya/)
})
