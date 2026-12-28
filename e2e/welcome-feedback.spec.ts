import { expect, test } from '@playwright/test'
import { players } from './match-players'
import { contrast, picture } from './readability'

for (const yes of [true, false]) {
  test(
    'the welcome page confirms the answer clearly after ' + (yes ? 'yes' : 'no'),
    async ({ page, browser }) => {
      const s = await players(browser, page, 4)
      try {
        const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
        await page.setViewportSize({ width: 320, height: 568 })
        await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: yes ? 'dark' : 'light' })
        await s.via(0, 'start')
        await expect(page.locator('.door-flow')).toHaveAttribute('data-stage', '3')
        await page.evaluate(() =>
          document.documentElement.style.setProperty('font-size', '200%', 'important'),
        )
        const reply = page
          .locator('.rsvp')
          .getByRole('button')
          .nth(yes ? 0 : 1)
        if (test.info().project.use.hasTouch) await reply.tap()
        else await reply.click()
        const note = page.locator('.one-message').getByRole('status')
        const text = yes ? 'You’re in!' : 'Marked unavailable'
        const button = note.getByRole('button', { name: text + ' · Close', exact: true })
        await expect(button).toHaveText(text)
        await expect(button).toBeInViewport({ ratio: 1 })
        const result = await button.evaluate((el) => {
          const box = el.getBoundingClientRect()
          const icons = Array.from(el.querySelectorAll('svg'), (icon) => icon.getBoundingClientRect())
          const centre = box.y + box.height / 2
          return {
            offset: Math.abs(box.left + box.right - innerWidth),
            centred: icons.every((icon) => Math.abs(icon.y + icon.height / 2 - centre) <= 1),
            clear: icons.every((icon) =>
              el.contains(document.elementFromPoint(icon.x + icon.width / 2, centre)),
            ),
            inset: icons[0].left > box.left && icons[1].right < box.right,
            fits: el.clientWidth >= el.scrollWidth && el.clientHeight >= el.scrollHeight,
          }
        })
        await picture(page, yes ? 'answered-yes' : 'answered-no')
        expect.soft(result.offset).toBeLessThanOrEqual(1)
        expect.soft(result.centred && result.clear && result.inset && result.fits).toBe(true)
        expect(await contrast(button)).toBeGreaterThanOrEqual(4.5)
        await button.press('Enter')
        await expect(note).toHaveCount(0)
        expect((await s.get()).group.games.find((m) => m.id === game)!.answers[s.roster[0]]).toBe(yes)
        if (yes) await expect(page.getByRole('dialog')).toBeVisible()
        await expect(note).toHaveCount(0)
      } finally {
        await s.cleanup()
      }
    },
  )
}
