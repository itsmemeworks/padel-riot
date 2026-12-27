import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'

it('sixteen squad members have distinct initials backgrounds that survive a reload and theme change', async ({
  page,
}) => {
  const h = make(':memory:', 16)
  try {
    const { group, admin } = await h.squad(16, true)
    await page.route('**/api/riot**', async (route) => {
      const request = route.request(),
        u = new URL(request.url())
      const body = request.method() === 'POST' ? request.postDataJSON() : undefined
      if (u.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      await route.fulfill({ json: await admin.hit(body, u.search) })
    })
    const avatar = page.locator('.member-controls .avatar')
    const swatches = () =>
      avatar.evaluateAll((rows) =>
        rows.map((n) => [getComputedStyle(n).backgroundColor, getComputedStyle(n).color]),
      )
    await page.goto('/#s/' + group + '/admin/members')
    await expect(avatar).toHaveCount(16)
    const first = await swatches()
    expect(new Set(first.map((x) => x[0])).size).toBe(16)
    expect(first.every(([, ink]) => ink === 'rgb(12, 18, 64)')).toBe(true)
    await page.evaluate(() =>
      localStorage.setItem('riot:dark', localStorage.getItem('riot:dark') === '1' ? '0' : '1'),
    )
    await page.reload()
    await expect(avatar).toHaveCount(16)
    expect(await swatches()).toEqual(first)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
