import { test, expect, type Page } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { picture } from './readability'

const match = makeDemo().group.games.find((m) => m.id.startsWith('demo-') && m.score)!

async function clear(page: Page, step: string) {
  const toast = page.locator('.one-message .toast')
  await toast.focus()
  await expect(toast).toBeInViewport({ ratio: 1 })
  const collisions = await toast.evaluate(async (notice) => {
    await document.fonts.ready
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
    const box = notice.getBoundingClientRect()
    const targets = document.querySelectorAll(
      '.result-share button, .poster-tools small, .proof-privacy p, .result-share [role=status]',
    )
    const problems: string[] = []
    for (const el of [notice, ...targets]) {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height || el.closest('dialog')) continue
      const x = Math.min(r.right, box.right) - Math.max(r.left, box.left)
      const y = Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top)
      const name = el.getAttribute('aria-label') || el.textContent
      if (el !== notice && x > 0.05 && y > 0.05) problems.push(name + ' overlaps by ' + y)
      if (el === notice || el.matches('header button, .proof-foot button')) {
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        if (r.top >= 0 && r.bottom <= innerHeight && !el.contains(hit)) problems.push(name + ' covered')
      }
    }
    return problems
  })
  await picture(page, step)
  expect.soft(collisions, step).toEqual([])
}

for (const kind of ['match', 'cup']) {
  test(kind + ' sharing leaves notices, privacy and close controls in reach', async ({ page }, info) => {
    const desktop = info.project.name === 'desktop'
    const large = info.project.name !== 'phone'
    const width = desktop ? 1440 : large ? 390 : 320
    const height = desktop ? 900 : large ? 844 : 568
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    })
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await page.goto('/?lang=en#demo/cups/start')
    if (large)
      await page.evaluate(() =>
        document.documentElement.style.setProperty('font-size', '200%', 'important'),
      )
    await button('Start a Mini Cup').click()
    await button('Start it and tell everyone').click()
    await button('Finish season').click()
    const toast = page.locator('.one-message .toast')
    await expect(toast).toHaveText('Demo results updated')
    if (kind === 'match') {
      const proof = new URL(page.url())
      proof.hash = 'demo/match/' + match.id + '/share'
      await page.goto(proof.href)
      await expect(page.locator('.proof-stage img')).toBeVisible()
      if (!desktop) await expect(page.locator('.proof-foot button')).toBeInViewport({ ratio: 1 })
    } else {
      await button('Share Cup table').click()
      await expect(page.locator('.poster-export .league-card img')).toBeVisible()
    }
    const close = page.locator('.result-share header button')
    await expect(close).toBeInViewport({ ratio: 1 })
    await clear(page, kind + '-open')
    if (kind === 'cup') {
      const privacy = page.getByRole('switch', { name: 'Names and faces' })
      await privacy.press('Space')
      await expect(privacy).toHaveAttribute('aria-checked', 'false')
      await expect(page.locator('.poster-tools .proof-menu small')).toHaveText('Numbers only')
      await expect(page.locator('.poster-export .league-card img')).toHaveAttribute(
        'alt',
        /Player [1-9]/,
      )
      await clear(page, 'cup-numbers')
    }
    const note = page.locator(kind === 'cup' ? '.poster-tools > small' : '.proof-privacy')
    await note.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'end' }))
    await clear(page, kind + '-privacy')
    if (kind === 'match') await toast.press('Enter')
    else await toast.click()
    await expect(toast).toHaveCount(0)
    await close.click()
    await expect(page.locator('.result-share')).toHaveCount(0)
  })
}
