import { test, expect } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { confirmed } from '../shared/model'

const demo = makeDemo()
const m = demo.group.games.find(
  (item) => item.id.startsWith('demo-') && item.score && confirmed(item, Date.now()),
)!
test('The proof is a personal export with three looks and a device-only preference', async ({
  page,
}, info) => {
  const phone = info.project.name === 'mobile'
  await page.addInitScript(() => {
    const put = (k: string, v: unknown) => Reflect.set(window, k, v)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (t: string) => put('lastProof', t) },
    })
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', {
      value: async (d: ShareData) => {
        put('share', d.files?.[0]?.name)
        throw new DOMException('Cancelled', 'AbortError')
      },
    })
  })
  await page.goto('/?lang=en#demo/match/' + m.id + '/share')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const poster = page.locator('.card-art img')
  await expect(btn('Back page')).toBeVisible({})
  await btn('Back page').click()
  const edit = async () => {
    if (phone) await page.locator('.proof-adjust').click()
  }
  await edit()
  await btn('Tall').click()
  await btn('Mine.').click()
  await page.getByRole('switch', { name: 'Names and faces' }).click()
  if (phone) await btn('Done').click()
  await expect(poster).toHaveAttribute('alt', /Us.+Them/is)
  await expect
    .poll(() => poster.evaluate((n: HTMLImageElement) => [n.naturalHeight, n.naturalWidth]))
    .toEqual([1920, 1080])
  const url = await poster.getAttribute('src')
  await btn('Send it').click()
  await expect(page.getByRole('status').filter({ hasText: 'Still here' })).toBeVisible()
  expect(await poster.getAttribute('src')).toEqual(url)
  await btn('Copy it as text').click()
  const text: string = await page.evaluate(() => Reflect.get(window, 'lastProof'))
  for (const str of [
    ...demo.group.players.map((p) => p.name),
    m.venue,
    m.day,
    m.time,
    demo.group.name,
    'https:',
  ])
    expect(text).not.toContain(str)
  await page.reload()
  await expect(btn('Back page')).toHaveAttribute('aria-pressed', 'true')
  await btn('Big score').click()
  await expect(poster).toBeVisible()
  await expect.poll(() => poster.evaluate((n: HTMLImageElement) => n.naturalHeight)).toEqual(1080)
})
test('Text and retry stay available when the canvas is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = (callback) => callback(null)
  })
  await page.goto('/?lang=en#demo/match/' + m.id + '/share')
  await expect(page.getByRole('button', { name: 'Copy it as text' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Try the picture again' })).toBeEnabled()
})

test('double-sized Finnish style names stay with their miniatures without splitting words', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?lang=fi#demo/match/' + m.id + '/share')
  const rail = page.locator('.proof-rail')
  await expect(rail.locator('img')).toHaveCount(3)
  await page.evaluate(async () => {
    document.documentElement.style.setProperty('font-size', '200%', 'important')
    await document.fonts.ready
  })
  const label = rail.getByRole('button', { name: 'Takasivu', exact: true })
  await expect(label).toBeVisible()
  const lines = await label.evaluate((el) => {
    const range = document.createRange()
    range.selectNodeContents(el.lastChild!)
    return range.getClientRects().length
  })
  expect(lines).toBe(1)
  await label.click()
  await expect(label).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
