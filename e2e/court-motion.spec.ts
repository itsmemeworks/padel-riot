import { expect, test } from '@playwright/test'

for (const quiet of [false, true]) {
  test(
    'the court moves into a player card and a score changes the sky' + (quiet ? ' with motion off' : ''),
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: quiet ? 'reduce' : 'no-preference' })
      await page.addInitScript(() => {
        localStorage.setItem('riot:dark', '0')
        const root = document
        root.addEventListener('animationstart', (event) => {
          if (['court-to-season', 'match-splash'].includes(event.animationName)) {
            root.documentElement.dataset.effects =
              (root.documentElement.dataset.effects || '') + ' ' + event.animationName
          }
        })
      })
      await page.goto('/#demo/match/next')
      const finn = page.locator('.match-main .court-aim').filter({ hasText: 'Finn' }).first()
      await expect(finn).toBeVisible()
      await finn.click()
      await expect(page.locator('.pass-identity h1:visible')).toHaveText('Finn')
      await expect(page.getByRole('heading', { name: 'Finn', exact: true }).first()).toBeVisible()
      const html = page.locator('html')
      if (!quiet) await expect(html).toHaveAttribute('data-effects', /court-to-season/)
      await page.goto('/#demo/home')
      const hero = page.locator('.night-home')
      const pageStage = page.locator('.app.club')
      await expect(pageStage).toHaveAttribute('data-moment', 'agree')
      await hero.getByRole('button', { name: 'That’s right' }).click()
      await expect(hero.getByRole('heading', { name: 'So, who won?' })).toBeVisible()
      if (!quiet) await expect(html).toHaveAttribute('data-effects', /match-splash/)
      else await expect(html).not.toHaveAttribute('data-effects', /.+/)
      await expect(page.locator('.match-splash:visible')).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    },
  )
}

test('a new arrival drops immediately, without replaying the other players', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#demo/match/next')
  const strip = page.locator('.demo-bar')
  await strip.getByRole('button', { name: 'Change' }).click()
  await page.getByRole('button', { name: 'Play as Max' }).click()
  await expect(strip).toContainText('You’re Max')
  const live = page.locator('.match-main .court-aim')
  await expect(live.filter({ hasText: 'Max' })).toHaveCount(0)
  const finn = live.filter({ hasText: 'Finn' })
  await expect(finn).toBeVisible()
  const before = await finn.elementHandle()
  await expect(live.nth(1)).toHaveCSS('animation-delay', '0.13s')
  await page.getByRole('button', { name: 'I’m in', exact: true }).first().click()
  const me = live.filter({ hasText: 'Max' })
  await expect(me).toBeVisible()
  expect(await finn.evaluate((el, first) => el === first, before)).toBe(true)
  await expect(me).toHaveCSS('animation-duration', '0.9s')
  expect(await me.evaluate((el) => getComputedStyle(el).animationDelay)).toBe('0s')
})
