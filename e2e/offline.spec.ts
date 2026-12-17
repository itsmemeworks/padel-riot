import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { sourceForBuild } from '../shared/source'

test('the single-file demo draws teams and completes a season offline without contacting a live host', async ({
  page,
  context,
}) => {
  const body = await readFile(new URL('../build/demo/index.html', import.meta.url), 'utf8')
  expect(body.includes('/api/riot')).toBe(false)
  expect(body.includes("connect-src 'none'")).toBe(true)
  const requests: string[] = []
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 100))
  })
  page.on('request', (r) => {
    if (r.resourceType() !== 'document') requests.push(r.resourceType())
  })
  const base = 'https://offline.example/'
  await page.route('**/*', (r) =>
    r.request().url() === base
      ? r.fulfill({ body, contentType: 'text/html; charset=utf-8' })
      : r.abort(),
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(base + '#create')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.getByRole('link', { name: 'Open demo', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/#top$/)
  await expect(page.locator('a[href="#app"],a[href="#create"]')).toHaveCount(0)
  const source = sourceForBuild(process.env.VITE_RIOT_SOURCE_URL)
  const link = page.getByRole('link', { name: 'Source code' })
  if (source) await expect(link).toHaveAttribute('href', source)
  else await expect(link).toHaveCount(0)
  await context.setOffline(true)
  try {
    await btn('Draw sit-out').click()
    const draw = page.getByRole('dialog')
    await expect(draw.locator('.draw-who.landed b')).toHaveCount(4)
    await btn('Draw teams').click()
    await expect(draw.locator('.jersey.latched b')).toHaveCount(4)
    await page.keyboard.press('Escape')
    await expect(draw).toHaveCount(0)
    await page.getByRole('link', { name: 'Try admin' }).first().click()
    await btn('Start Mini Cup').click()
    await btn('Finish season').click()
    await expect(page.getByText('8 of 8 matches')).toBeVisible()
    await btn('My account').click()
    if (source) await expect(link).toHaveAttribute('href', source)
    await btn('Add ten years of results').click()
    await btn('Browse by year').click()
    await expect(page.locator('.archive-bar [role=status]')).toHaveText('1–24 of 1,048 results')
    const portraits = page.locator('.list-grid .avatar.club-portrait')
    expect(await portraits.count()).toBeGreaterThanOrEqual(96)
    // Offline portraits share one embedded image. The document must not
    // grow by hundreds of kilobytes for every avatar in a list.
    expect(
      await portraits.evaluateAll((nodes) =>
        nodes.every((el) => !el.getAttribute('style')?.includes('data:image')),
      ),
    ).toBe(true)
    await expect(portraits.first()).toHaveCSS('background-image', /data:image\/webp/)
    await page.getByRole('link', { name: 'Exit demo' }).click()
    await expect(page.locator('.site-nav')).toBeVisible()
    expect(requests).toEqual([])
    expect(errors).toEqual([])
  } finally {
    await context.setOffline(false)
  }
})
