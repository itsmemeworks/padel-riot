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

for (const yes of [true, false]) {
  for (const zoom of [100, 200]) {
    const choice = (yes ? 'yes' : 'no') + '-' + zoom
    test(
      'the welcome photo and disclosure stay clear of the reply at ' + choice,
      async ({ page, browser }) => {
        const s = await players(browser, page, 4)
        try {
          // A previous reply keeps the first-yes prompt out of this scroll check.
          const other = (await s.act(0, { type: 'book', booking: { ...s.booking, time: '18:00' } }))
            .game!
          await s.act(0, { type: 'answer', game: other, yes: true })
          const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
          await page.setViewportSize({ width: 320, height: 568 })
          await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: yes ? 'dark' : 'light' })
          await s.via(0, 'start')
          await expect(page.locator('.door-flow')).toHaveAttribute('data-stage', '3')
          if (zoom === 200)
            await page.evaluate(() =>
              document.documentElement.style.setProperty('font-size', '200%', 'important'),
            )
          const reply = page.locator('.rsvp button').nth(yes ? 0 : 1)
          const touch = test.info().project.use.hasTouch
          if (touch) await reply.tap()
          else await reply.click()

          const note = page.locator('.one-message .toast')
          await expect(note).toHaveAccessibleName(
            (yes ? 'You’re in!' : 'Marked unavailable') + ' · Close',
          )
          await note.focus()
          const panel = page.locator('.welcome-photo')
          const picker = panel.locator('label.file')
          const input = picker.locator('input')
          await expect(input).toBeEnabled()
          await expect(panel.locator('small')).toHaveText(
            'Anyone with a valid squad invite can see player photos.',
          )

          async function inspect(stop: string) {
            const result = await panel.evaluate(async (el) => {
              await new Promise<void>((done) =>
                requestAnimationFrame(() => requestAnimationFrame(() => done())),
              )
              const toast = document.querySelector('.one-message .toast')!
              const notice = toast.getBoundingClientRect()
              const parts = Array.from(el.querySelectorAll('label.file, small'), (part) => {
                const box = part.getBoundingClientRect()
                const samples = [box.top + 4, box.top + box.height / 2, box.bottom - 4].filter(
                  (y) => y >= 0 && y < innerHeight,
                )
                return {
                  top: box.top,
                  bottom: box.bottom,
                  overlap: Math.max(
                    0,
                    Math.min(box.bottom, notice.bottom) - Math.max(box.top, notice.top),
                  ),
                  clear: samples.every((y) =>
                    part.contains(document.elementFromPoint(box.left + box.width / 2, y)),
                  ),
                }
              })
              return {
                parts,
                close: toast.contains(
                  document.elementFromPoint(notice.right - 16, notice.top + notice.height / 2),
                ),
              }
            })
            await picture(page, 'photo-reply-' + choice + '-' + stop)
            console.log('Welcome photo', choice, stop, result)
            expect.soft(result.close).toBe(true)
            expect.soft(result.parts).toHaveLength(2)
            for (const row of result.parts) expect.soft(row).toMatchObject({ overlap: 0, clear: true })
            await expect(note).toBeInViewport({ ratio: 1 })
          }

          await picker.evaluate((el) => {
            const box = el.getBoundingClientRect()
            window.scrollBy({ top: box.bottom - innerHeight + 12, behavior: 'instant' })
          })
          await inspect('middle')
          await expect(picker).toBeInViewport({ ratio: 1 })
          await expect(note).toBeFocused()
          await page.keyboard.press('End')
          await expect
            .poll(() =>
              page.evaluate(() =>
                Math.ceil(document.documentElement.scrollHeight - innerHeight - scrollY),
              ),
            )
            .toBeLessThanOrEqual(1)
          await input.focus()
          await inspect('end')
          await expect(input).toBeFocused()
          await expect(picker).toBeInViewport({ ratio: 1 })
          await expect(panel.locator('small')).toBeInViewport({ ratio: 1 })
          const before = await panel.boundingBox()
          if (touch) await note.tap()
          else await note.click()
          await expect(note).toHaveCount(0)
          await expect(panel).toHaveCount(1)
          expect(await panel.boundingBox()).toEqual(before)
          await picture(page, 'photo-reply-' + choice + '-closed')
          expect((await s.get()).group.games.find((m) => m.id === game)!.answers[s.roster[0]]).toBe(yes)
        } finally {
          await s.cleanup()
        }
      },
    )
  }
}
