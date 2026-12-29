import { expect, type Locator, type Page } from '@playwright/test'
import { button, clipboard, sandboxClipboard } from './entry'
import { it } from './intercepted'
import { playedNight } from './review-night'
import { HOUR } from '../shared/model'
import { picture } from './readability'

// This player already saw the result. Keep the first-win celebration from
// covering the prediction table before the player can open the share sheet.
async function finaliseCalls(night: Awaited<ReturnType<typeof playedNight>>) {
  night.h.advance(38 * HOUR)
  await night.finish()
  const round = (await night.read()).review!.at
  await night.four[0].act({ type: 'revealResult', game: night.game, round })
}

async function exposeTile(page: Page, tile: Locator, name: string) {
  // The tiles can be inside the viewport but behind the floating tabs.
  await tile.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect
    .poll(() =>
      tile.evaluate((el) => {
        const { top, bottom, left, width } = el.getBoundingClientRect()
        const x = left + width / 2
        return [top + 4, (top + bottom) / 2, bottom - 4].every((y) =>
          el.contains(document.elementFromPoint(x, y)),
        )
      }),
    )
    .toBe(true)
  await picture(page, name)
}

for (const correct of [false, true])
  it(
    'equal predictions share the same place on ' + (correct ? 'three points' : 'zero points'),
    async ({ page }) => {
      const night = await playedNight(page)
      try {
        for (const actor of night.four.slice(0, 2))
          await actor.act({ type: 'predict', game: night.game, sets: correct ? [2, 1] : [1, 2] })
        await finaliseCalls(night)
        await night.visit('stats/guess')
        const list = page.locator('.prediction-lines >button')
        await expect(list).toHaveCount(2)
        await expect(page.locator('dialog[open]')).toHaveCount(0)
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
        await exposeTile(page, tile, 'guess-tile')
        expect.soft(await tile.innerText()).toMatch(correct ? /share the lead/i : /no points yet/i)
      } finally {
        await night.close()
      }
    },
  )

it('three incorrect calls earn no praise on the tile, page, picture or text', async ({ page }, info) => {
  await sandboxClipboard(page)
  const night = await playedNight(page)
  try {
    for (const actor of night.four.slice(0, 3))
      await actor.act({ type: 'predict', game: night.game, sets: [1, 2] })
    await finaliseCalls(night)
    await night.visit('stats')
    const tile = page.locator('.q-suggestions [data-tone=pink]')
    await expect(tile).toContainText('No points yet.')
    await expect(tile.locator('.night-number')).toHaveText('0')
    await expect(tile.locator('.avatar')).toHaveCount(0)
    await exposeTile(page, tile, 'three-wrong-tile')
    if (info.project.use.hasTouch) await tile.tap()
    else await tile.click()
    const list = page.locator('.prediction-lines > button')
    await expect(list.locator('> small')).toHaveText(['1', '1', '1'])
    await expect(list.locator('> .night-number')).toHaveText(['0', '0', '0'])
    await expect(page.locator('.main-body h1').first()).toHaveText('No points yet.')
    await expect(page.locator('dialog[open]')).toHaveCount(0)
    await picture(page, 'three-wrong-rows')
    await button(page, 'Share').click()
    const poster = page.locator('.q-print img')
    await expect(poster).toHaveAttribute('alt', /^No points yet\./)
    const alt = (await poster.getAttribute('alt'))!
    expect(alt.match(/^#1 · /gm)).toHaveLength(3)
    await picture(page, 'three-wrong-share')
    await button(page, 'Words').click()
    const words = await clipboard(page)
    expect(words).toMatch(/^No points yet\./)
    for (const copy of [words, alt, await page.locator('body').innerText()])
      expect(copy).not.toMatch(/saw it coming|share the lead|best from the bench|1 calls\b/i)
  } finally {
    await night.close()
  }
})
