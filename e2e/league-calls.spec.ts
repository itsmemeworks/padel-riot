import { expect } from '@playwright/test'
import { it } from './intercepted'
import { playedNight } from './review-night'
import { HOUR } from '../shared/model'
import { picture } from './readability'

for (const correct of [false, true])
  it(
    'equal predictions share the same place on ' + (correct ? 'three points' : 'zero points'),
    async ({ page }) => {
      const night = await playedNight(page)
      try {
        for (const actor of night.four.slice(0, 2))
          await actor.act({ type: 'predict', game: night.game, sets: correct ? [2, 1] : [1, 2] })
        night.h.advance(38 * HOUR)
        await night.finish()
        await night.visit('stats/guess')
        const list = page.locator('.prediction-lines >button')
        await expect(list).toHaveCount(2)
        await picture(page, 'guess')
        expect.soft(await list.locator('>small').allTextContents()).toEqual(['1', '1'])
        expect
          .soft(await list.locator('>.night-number').allTextContents())
          .toEqual(correct ? ['3', '3'] : ['0', '0'])
        const title = await page.locator('.main-body h1').first().innerText()
        expect.soft(title).toMatch(correct ? /share the lead/i : /no points yet/i)
        expect.soft(await page.locator('body').innerText()).not.toMatch(/saw it coming|1 calls\b/i)
        await night.visit('stats')
        const tile = page.locator('.q-suggestions [data-tone=pink]')
        await expect(tile).toBeVisible()
        await tile.scrollIntoViewIfNeeded()
        await picture(page, 'guess-tile')
        expect.soft(await tile.innerText()).toMatch(correct ? /share the lead/i : /no points yet/i)
      } finally {
        await night.close()
      }
    },
  )
