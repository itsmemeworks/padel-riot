import { test, expect, type Locator } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { localTime } from '../shared/model'
import { picture } from './readability'

async function centre(target: Locator) {
  await expect(target).toBeVisible()
  await target.evaluate(async (el) => {
    await document.fonts.ready
    el.scrollIntoView({ block: 'center', behavior: 'instant' })
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    )
  })
}

for (const [locale, width, height, reveal] of [
  ['de', 320, 568, 'Sag’s mir gleich'],
  ['fi', 320, 568, 'Kerro heti'],
  ['de', 390, 844, 'Sag’s mir gleich'],
  ['fi', 390, 844, 'Kerro heti'],
] as const) {
  test(
    'demo controls leave room for the court and match chat with large text in ' +
      locale +
      ' at ' +
      width,
    async ({ page }) => {
      const now = Date.parse('2026-11-12T15:00:00Z')
      await page.clock.setFixedTime(now)
      const board = makeDemo(now, 16, 'Europe/London')
      const day = localTime(now, board.group.settings.timeZone).day
      for (const [i, name] of ['Éloïse', 'Jürgen', 'Åström', 'Käthea'].entries()) {
        board.group.players[i].courtName = name
      }
      await page.addInitScript(
        (value) => localStorage.setItem('riot:demo-v1', value),
        JSON.stringify({ board, day }),
      )
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/?lang=' + locale + '#demo/match/predict')
      const strip = page.locator('.demo-ribbon')
      await expect(strip).toContainText('Éloïse')
      await page.evaluate(() =>
        document.documentElement.style.setProperty('font-size', '200%', 'important'),
      )
      const tell = page.getByRole('button', { name: reveal, exact: true })
      await centre(tell)
      await tell.click()
      const court = page.locator('.match-main .court-scene').first()
      const labels = court.locator('.court-tag')
      await expect(labels).toHaveCount(4)
      await centre(court)
      await picture(page, locale + '-court')
      const foot = page.locator('.match-body .match-primary')
      const bottom = (await foot.boundingBox())!.y
      const top = await strip.evaluate((el) => el.getBoundingClientRect().bottom)
      const places = await labels.evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect()
          return { name: el.textContent, top: r.top, bottom: r.bottom }
        }),
      )
      expect.soft(places.filter((p) => p.top < top - 1 || p.bottom > bottom + 1)).toEqual([])
      await expect(strip.locator('.demo-leave')).toBeInViewport({ ratio: 1 })
      const nav = page.locator('.match-tabs')
      await centre(nav)
      await picture(page, locale + '-tabs')
      const tabs = nav.locator('button')
      await expect(tabs).toHaveCount(3)
      const cut = await tabs.evaluateAll((els) =>
        els
          .filter((el) => {
            const r = el.getBoundingClientRect()
            const words = document.createRange()
            words.selectNodeContents(el.firstChild!)
            return (
              words.getClientRects().length > 1 ||
              el.scrollWidth > el.clientWidth + 1 ||
              !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
            )
          })
          .map((el) => el.textContent),
      )
      expect.soft(cut).toEqual([])
      await tabs.nth(1).click()
      const field = page.locator('.compose textarea')
      await field.fill('Nos vemos en la pista.')
      await centre(field)
      await expect(field).toBeFocused()
      await expect(field).toBeInViewport({ ratio: 1 })
      await picture(page, locale + '-message')
      const edge = await strip.evaluate((el) => el.getBoundingClientRect().bottom)
      const start = await nav.evaluate((el) => el.getBoundingClientRect().top)
      expect.soft(start, 'Keep the chat tabs below the demo controls').toBeGreaterThanOrEqual(edge)
      await expect(page.locator('.room-toolbar .compose')).toBeInViewport({ ratio: 1 })
      expect((await page.locator('.room-thread .convo').boundingBox())!.height).toBeGreaterThan(44)
      await expect(strip.locator('.demo-change')).toBeInViewport({ ratio: 1 })
      await strip.locator('.demo-leave').click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(field).toHaveValue('Nos vemos en la pista.')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width + 1,
      )
    },
  )
}
