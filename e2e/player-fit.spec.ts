import { test, expect, type Page } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { history } from '../shared/model'
import { record } from '../shared/stats'
import { fits } from './match-players'
import { picture, contrast } from './readability'

function widths(page: Page) {
  return page.viewportSize()!.width < 768
    ? [[390, 844]]
    : [
        [820, 1180],
        [1440, 900],
      ]
}
test('Player legends and result arrows align with their own label and the period has a single control', async ({
  page,
}) => {
  const r = record(history(makeDemo().group), 'p2')
  for (const [width, height] of widths(page)) {
    await page.setViewportSize({ width, height })
    await page.goto('/#demo/player/p2')
    const legend = page.locator('.turn-key')
    const link = page.locator('.player-form .q-rolling button.q-note')
    await expect(legend).toBeVisible()
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await picture(page, width + '-card')
    await link.scrollIntoViewIfNeeded()
    await picture(page, width + '-link')
    await legend.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await picture(page, width + '-legend')
    const offsets = await page
      .locator('.turn-key > small,.player-form .q-rolling button.q-note')
      .evaluateAll((nodes) =>
        nodes.map((n) => {
          const icon = n.querySelector('svg,i')!.getBoundingClientRect()
          const text =
            n.querySelector('span') ??
            Array.from(n.childNodes).find(
              (child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim(),
            )
          const range = document.createRange()
          range.selectNodeContents(text!)
          const label = range.getBoundingClientRect()
          return {
            title: text!.textContent,
            centre: Math.abs((icon.top + icon.bottom - label.top - label.bottom) / 2),
            beside: icon.right <= label.left + 1 || label.right <= icon.left + 1,
          }
        }),
      )
    expect(offsets.length).toBeGreaterThanOrEqual(5)
    for (const o of offsets) {
      expect.soft(o.centre, o.title!).toBeLessThan(3)
      expect.soft(o.beside).toBe(true)
    }
    const period = page.getByRole('button', { name: /Stats period/ })
    await expect.soft(period).toHaveCount(1, { timeout: 400 })
    await expect.soft(page.locator('.pass-card')).toContainText(r.total + ' matches', { timeout: 400 })
    const plans = page.locator('.player-plans')
    const tickets = plans.locator('.pass-ticket')
    await expect(tickets).toHaveCount(1)
    const whole = await tickets.evaluate((el) => el.clientWidth >= el.parentElement!.clientWidth - 2)
    expect.soft(whole).toBe(true)
    await plans.getByRole('button', { name: /Show .* more/ }).click()
    await expect(tickets).toHaveCount(2)
    expect.soft(await tickets.evaluateAll(([a, b]) => a.clientWidth === b.clientWidth)).toBe(true)
    await picture(page, width + '-next')
    const venues = tickets.locator('small')
    await expect(venues).toHaveText([/Court\s+2/, /Court\s+2/])
    const lines = await venues.evaluateAll((labels) =>
      labels.map((label) => {
        const text = label.lastChild!
        const range = document.createRange()
        range.setStart(text, text.textContent!.lastIndexOf('Court'))
        range.setEnd(text, text.textContent!.length)
        return new Set(Array.from(range.getClientRects(), (box) => box.top)).size
      }),
    )
    console.log('Court label lines', width, lines)
    expect.soft(lines).toEqual([1, 1])
    await fits(page)
    await plans.getByRole('button', { name: 'Show less' }).click()
    await expect(tickets).toHaveCount(1)
    await expect(plans.getByRole('button', { name: /Show .* more/ })).toBeVisible()
  }
})

test('The lift chart uses Jay’s court colour, sizeable percentages and a clear baseline', async ({
  page,
}) => {
  for (const [width, height] of widths(page)) {
    await page.setViewportSize({ width, height })
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto('/#demo/stats/carry')
      const scale = page.locator('.lift-scale')
      await expect(scale).toBeVisible()
      await scale.scrollIntoViewIfNeeded()
      await picture(page, width + '-' + colorScheme + '-lift')
      const withJay = scale.locator(':scope > div').last()
      const v = withJay.locator('b')
      await expect(v).toHaveText('89%')
      await expect(withJay.locator('button').last()).toHaveAttribute('data-form-player', 'p2')
      const gain = scale.locator(':scope > span')
      await expect(gain).toContainText('+43')
      const bars = await scale.locator(':scope > div').evaluateAll((es) =>
        es.map((el) => {
          const label = el.querySelector('b')!
          const ink = label.getBoundingClientRect(),
            box = el.getBoundingClientRect()
          const top = el.querySelector('button')!.getBoundingClientRect()
          return {
            color: getComputedStyle(el).backgroundColor,
            size: parseFloat(getComputedStyle(label).fontSize),
            inset: ink.top - box.top,
            between: ink.left >= box.left - 1 && ink.right <= box.right + 1,
            touches: Math.abs(box.top - top.bottom),
          }
        }),
      )
      const rise = await gain.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
      console.log(width, colorScheme, bars, rise)
      expect.soft(bars[1].color).toBe('rgb(255, 103, 152)')
      expect.soft(bars[1].size).toBeGreaterThanOrEqual(44)
      expect.soft(rise).toBeGreaterThanOrEqual(39)
      for (const bar of bars) {
        expect.soft(bar.inset).toBeGreaterThanOrEqual(8)
        expect.soft(bar.between).toBe(true)
        expect.soft(bar.touches).toBeLessThan(2)
      }
      expect.soft(await contrast(v)).toBeGreaterThanOrEqual(4.5)
      await fits(page)
    }
  }
})
