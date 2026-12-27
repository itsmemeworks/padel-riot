import { expect, test, type Locator, type Page } from '@playwright/test'
import { HOUR, shift } from '../shared/model'
import { parseScore } from '../shared/csv'
import { it } from './intercepted'
import { players } from './match-players'
import { playedNight } from './review-night'
import { picture } from './readability'

// Inspect the place column as the actual poster is painted. A correct title
// or screen-reader description alone cannot establish what the PNG contains.
async function watchPaint(page: Page) {
  await page.addInitScript(() => {
    const pen = CanvasRenderingContext2D.prototype
    const paint = pen.fillText
    const seen = new WeakMap<HTMLCanvasElement, string[]>()
    pen.fillText = function (text, x, y, width) {
      if (
        this.canvas.width === 1080 &&
        [24, 32, 123].includes(x) &&
        this.textAlign === 'center' &&
        /^(?:\d+|–)$/.test(text)
      ) {
        const ranks = seen.get(this.canvas) ?? []
        ranks.push(text)
        seen.set(this.canvas, ranks)
        document.documentElement.dataset.posterPlaces = ranks.join(',')
      }
      return paint.call(this, text, x, y, width)
    }
  })
}

async function check(page: Page, image: Locator, expected: string[], slug: string) {
  await expect(image).toHaveJSProperty('naturalWidth', 1080)
  const { alt, ranks } = await image.evaluate((img: HTMLImageElement) => ({
    alt: img.alt,
    ranks: document.documentElement.dataset.posterPlaces?.split(','),
  }))
  await picture(page, slug)
  expect.soft(ranks, 'painted places').toEqual(expected)
  const places = Array.from(alt.matchAll(/^(?:#(\d+)|(\d+)\.|(–)\.?) /gm), (m) => m[1] ?? m[2] ?? m[3])
  expect.soft(places, alt).toEqual(expected)
}

test('league exports paint the tied places and leave newcomers unranked', async ({ page, browser }) => {
  await watchPaint(page)
  const s = await players(browser, page, 6)
  try {
    const rows = Array.from({ length: 6 }, (_, i) => ({
      booking: { ...s.booking, day: shift(s.booking.day, i - 20) },
      slots: [...s.roster.slice(0, 2), ...(i === 5 ? s.roster.slice(4) : s.roster.slice(2, 4))],
      score: parseScore('6-3 6-4'),
    }))
    await s.act(0, { type: 'history', rows })
    await s.via(0, 'stats')
    await page.getByRole('button', { name: 'Table', exact: true }).click()
    const cells = page.locator('.q-units tbody tr > td:first-child')
    const places = ['1', '1', '3', '3', '–', '–']
    await expect(cells).toHaveCount(places.length)
    expect.soft(await cells.allTextContents()).toEqual(places)
    await page.getByRole('button', { name: 'Share', exact: true }).click()
    const poster = page.locator('.q-print img')
    await check(page, poster, places, 'league-places')
    await page.getByRole('dialog').getByRole('switch', { name: /Names/ }).click()
    await expect(poster).toHaveAttribute('alt', /Player 1/)
    await check(page, poster, places, 'league-anonymous')
  } finally {
    await s.cleanup()
  }
})

for (const wrong of [false, true]) {
  it(
    'Cup table and prediction exports agree on ' + (wrong ? 'zero-point ties' : 'shared places'),
    async ({ page }) => {
      await watchPaint(page)
      const night = await playedNight(page, 4, undefined, true)
      try {
        const { game, four } = night
        const cup = 'cups/' + (await night.read()).cup
        for (const [i, actor] of four.slice(0, 3).entries())
          await actor.act({ type: 'predict', game, sets: wrong || i === 2 ? [1, 2] : [2, 0] })
        night.h.advance(38 * HOUR)
        await night.finish()
        const round = (await night.read()).review!.at
        await four[0].act({ type: 'revealResult', game, round })
        await night.visit(cup + '/share')
        await check(page, page.locator('.league-card img'), ['1', '1', '3', '3'], 'cup-places')
        await night.visit(cup + '/calls')
        const table = page.locator('.season-tips .season-place')
        const places = ['1', '1', wrong ? '1' : '3', '–']
        await expect(table).toHaveCount(places.length)
        expect.soft(await table.allTextContents()).toEqual(places)
        await expect(page.locator('.season-single h1').first()).toHaveText(
          wrong ? 'No points yet.' : '2 share the lead.',
        )
        await picture(page, 'prediction-places')
        const share = page.getByRole('button', { name: 'Share card', exact: true })
        await share.click()
        const poster = page.locator('.predictions-table .poster-image img')
        await check(page, poster, places, 'prediction-share')
        await page.getByRole('switch', { name: 'Names and avatars' }).click()
        await expect(poster).toHaveAttribute('alt', /Player 1/)
        await check(page, poster, places, 'prediction-anonymous')
        await night.visit('stats/guess')
        await page.getByRole('button', { name: 'Share', exact: true }).click()
        await check(page, page.locator('.q-print img'), places.slice(0, 3), 'league-predictions')
      } finally {
        await night.close()
      }
    },
  )
}

it('the first Cup result leaves four waiting players out of the places', async ({ page }) => {
  await watchPaint(page)
  const night = await playedNight(page, 8, undefined, true)
  try {
    const { game, four } = night
    const cup = 'cups/' + (await night.read()).cup
    night.h.advance(38 * HOUR)
    await night.finish()
    const round = (await night.read()).review!.at
    await four[0].act({ type: 'revealResult', game, round })
    await night.visit(cup + '/table')
    const places = ['1', '1', '3', '3', '–', '–', '–', '–']
    const cells = page.locator('.season-results:visible tbody .season-place')
    await expect(cells).toHaveCount(8)
    expect.soft(await cells.allTextContents()).toEqual(places)
    await picture(page, 'first-cup-result')
    await night.visit(cup + '/share')
    const poster = page.locator('.league-card img')
    await check(page, poster, places.slice(0, 5), 'first-cup-square')
    await page.getByRole('button', { name: 'Tall, everyone' }).click()
    await expect(poster).toHaveJSProperty('naturalHeight', 1920)
    await check(page, poster, places, 'first-cup-share')
  } finally {
    await night.close()
  }
})
