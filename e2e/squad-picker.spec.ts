import { expect } from '@playwright/test'
import { it as test } from './intercepted'
import { fits, players } from './match-players'

const river = '88888888-1212-4789-8666-444444444444'
const hill = '33333333-1212-4789-8666-444444444444'
const park = '55555555-1212-4789-8666-444444444444'
test('each squad is one court link, including waiting requests, with no new squad on a claimed server', async ({
  page,
}) => {
  const groups = [
    { id: river, name: 'Thursday Night', pending: false },
    { id: hill, name: 'A'.repeat(42), pending: false },
    { id: park, name: 'The Lob Club', pending: true },
  ]
  await page.route('**/api/riot**', (r) =>
    r.fulfill({ json: { lobby: { groups, operator: false, installation: 'claimed' } } }),
  )
  await page.goto('/#app')
  await expect(page.getByRole('heading', { name: 'Which lot tonight?' })).toBeVisible()
  const courts = page.locator('.checked-grid a[href^="#s/"]')
  await expect(courts).toHaveCount(3)
  await expect(courts.filter({ hasText: 'The Lob Club' })).toContainText('Waiting')
  await expect(page.locator('a[href="#create"]')).toHaveCount(0)
  await expect(page.locator('main textarea')).toHaveCount(0)
  for (const [index, g] of groups.entries()) {
    await expect(courts.nth(index)).toHaveAttribute('href', '#s/' + g.id)
    await expect(courts.nth(index)).toContainText(g.name)
  }
  await expect
    .poll(() =>
      courts
        .locator('img')
        .evaluateAll((nodes) => nodes.filter((n) => (n as HTMLImageElement).naturalWidth).length),
    )
    .toBe(3)
  await fits(page)
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await fits(page)
  await page.getByRole('link', { name: /Missing one/ }).click()
  await expect(page.getByRole('heading', { name: 'Then don’t join twice.' })).toBeVisible()
  await page.getByRole('link', { name: 'Paste my link' }).click()
  await expect(page.getByLabel('Your private link')).toHaveValue('')
})

test('the picker keeps only the local time from each opened squad and drops a former squad', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.act(0, {
      type: 'book',
      booking: { ...s.booking, link: 'https://app.playtomic.com/t/Fiction1' },
    })
    await s.via(0, '')
    const slot = 'riot:next-night:' + s.group
    const saved = () => page.evaluate((key) => localStorage.getItem(key), slot)
    await expect.poll(saved).toContain('14:00')
    expect(await saved()).not.toMatch(
      /Fiction1|Harbour|Nine Lobs|Maya|venue|invite|players|photo|squad|note/i,
    )
    const next = new URL('/#app', s.paths).href
    await page.goto(next)
    await expect(page.getByRole('heading', { name: 'Just the one lot, then.' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Nine Lobs/ })).toContainText('14:00')
    await page.route('**/api/riot**', (r) =>
      r.fulfill({ json: { lobby: { operator: true, groups: [] } } }),
    )
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Good mates. Bad losers.' })).toBeVisible()
    await expect.poll(saved).toBeNull()
    await expect(page.locator('a[href="#create"]')).toBeVisible()
  } finally {
    await s.cleanup()
  }
})
