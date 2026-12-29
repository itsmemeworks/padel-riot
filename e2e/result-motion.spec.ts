import { expect } from '@playwright/test'
import { it } from './intercepted'
import { picture } from './readability'
import { playedNight } from './review-night'
import { HOUR } from '../shared/model'

for (const mode of ['system', 'app', 'changed', 'regular']) {
  it('a first win shows the correct score and run with ' + mode + ' motion', async ({ page }) => {
    const n = await playedNight(page)
    try {
      n.h.advance(38 * HOUR)
      await n.finish()
      await page.emulateMedia({ reducedMotion: mode === 'system' ? 'reduce' : 'no-preference' })
      await page.addInitScript((quiet) => {
        if (quiet) localStorage.setItem('riot:quiet', '1')
        // Read the first committed picture. Polling might miss the count before
        // the ball arrives, or accept an incorrect frame that later settled.
        const frames: string[] = []
        Reflect.set(window, 'resultPictures', frames)
        const read = () => {
          const dialog = document.querySelector('dialog.result-night[open]')
          if (!dialog) return
          const text = (selector: string) => dialog.querySelector(selector)?.textContent ?? '-'
          const frame = [
            dialog.getAttribute('data-final'),
            dialog.querySelectorAll('.finish-rain i').length,
            text('.court-print [data-side="0"] b'),
            text('.court-print [data-side="1"] b'),
            text('.finish-run b'),
          ].join(' ')
          if (frames.at(-1) !== frame) frames.push(frame)
        }
        new MutationObserver(read).observe(document, {
          childList: true,
          attributes: true,
          characterData: true,
          subtree: true,
        })
      }, mode === 'app')
      await n.visit('')
      const dialog = page.getByRole('dialog', { name: 'Score confirmed' })
      await expect(dialog).toBeVisible()
      const history = () => page.evaluate(() => Reflect.get(window, 'resultPictures') as string[])
      const rain = page.viewportSize()!.width < 700 ? 26 : 44
      const start = 'false ' + rain + ' - - 0'
      const final = 'true 0 2 0 1'
      if (mode === 'changed') {
        expect((await history())[0]).toBe(start)
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await expect.soft(dialog).toHaveAttribute('data-final', 'true', { timeout: 900 })
      }
      if (mode !== 'regular') {
        await picture(page, 'first-' + mode)
        const first = await history()
        console.log(mode, 'first pictures', first)
        expect.soft(first).toEqual(mode === 'changed' ? [start, final] : [final])
        await page.emulateMedia({ reducedMotion: 'no-preference' })
      }
      await expect(dialog).toHaveAttribute('data-final', 'true')
      await expect(dialog.locator('.finish-run b')).toHaveText('1')
      await expect(dialog.locator('.finish-rain')).toHaveCount(0)
      await picture(page, 'settled-' + mode)
      const frames = await history()
      console.log(mode, 'all pictures', frames)
      if (mode === 'regular')
        expect(frames).toEqual([start, 'false ' + rain + ' 2 0 0', 'false ' + rain + ' 2 0 1', final])
      else expect(frames.slice(frames.indexOf(final))).toEqual([final])
    } finally {
      await n.close()
    }
  })
}
