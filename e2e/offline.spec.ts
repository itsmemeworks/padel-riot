import { test, expect, type Request } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { sourceForBuild } from '../shared/source'
import { localCardImage } from './match-site'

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
  const base = 'https://offline.example/'
  const isEntry = (req: Request) =>
    req.url() === base && req.method() === 'GET' && req.resourceType() === 'document'
  page.on('request', (req) => {
    if (!isEntry(req) && !localCardImage(req, base)) requests.push(req.resourceType() + ' ' + req.url())
  })
  await page.route('**/*', (route) => {
    const req = route.request()
    if (isEntry(req)) return route.fulfill({ body, contentType: 'text/html; charset=utf-8' })
    if (localCardImage(req, base)) return route.continue()
    return route.abort()
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(base + '#create')
  expect(errors, 'the standalone bundle must start without a module URL').toEqual([])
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
    // Force the offline match card to finish rendering before leaving the page.
    const preview = page.locator('#match-day .paper-card')
    await preview.scrollIntoViewIfNeeded()
    const card = preview.locator('img')
    await expect(card).toHaveAttribute('src', /^blob:https:\/\/offline\.example\//)
    await expect(card).toHaveJSProperty('naturalWidth', 1080)
    await expect(card).toHaveJSProperty('naturalHeight', 1080)
    expect(requests).toEqual([])
    await btn('Draw sit-out').click()
    const draw = page.getByRole('dialog')
    await expect(draw.locator('.draw-who.landed b')).toHaveCount(4)
    await btn('Draw teams').click()
    await expect(draw.locator('.jersey.latched b')).toHaveCount(4)
    await page.keyboard.press('Escape')
    await expect(draw).toHaveCount(0)
    await page.getByRole('link', { name: 'Try admin' }).first().click()
    await page.getByRole('button', { name: /^The Cup View or manage season/ }).click()
    await btn('Start a Cup').click()
    await btn('Start a Mini Cup').click()
    await btn('Start it and tell everyone').click()
    await btn('Finish season').click()
    await expect(page.locator('.season-board')).toContainText('8 of 8 played')
    await page.goto(base + '#demo/account')
    if (source) await expect(link).toHaveAttribute('href', source)
    await page.goto(base + '#demo/admin')
    await btn('Add ten years of results').click()
    await btn('Browse by year').click()
    await expect(page.locator('.archive-bar [role=status]')).toHaveText('1–24 of 1,048 results')
    const portraits = page.locator('.set-row .avatar.club-portrait')
    expect(await portraits.count()).toBeGreaterThanOrEqual(96)
    // Offline portraits share one embedded image. The document must not
    // grow by hundreds of kilobytes for every avatar in a list.
    expect(
      await portraits.evaluateAll((nodes) =>
        nodes.every((el) => !el.getAttribute('style')?.includes('data:image')),
      ),
    ).toBe(true)
    await expect(portraits.first()).toHaveCSS('background-image', /data:image\/webp/)
    await page.locator('.demo-leave').click()
    await page.getByRole('link', { name: 'Just leave' }).click()
    await expect(page.locator('.site-nav')).toBeVisible()
    expect(requests).toEqual([])
    expect(errors).toEqual([])
  } finally {
    await context.setOffline(false)
  }
})
