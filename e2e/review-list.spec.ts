import { expect } from '@playwright/test'
import { it } from './intercepted'
import { playedNight } from './review-night'
import { picture } from './readability'
import { HOUR, confirmed } from '../shared/model'
import { parseScore } from '../shared/csv'

it('open score choices stay neutral in the calendar and the results list', async ({ page }) => {
  const n = await playedNight(page)
  try {
    n.h.advance(38 * HOUR)
    await n.post('4-6 3-6')
    const { game, four } = n
    const tickets = page.locator('.night-ticket-row')
    const rows = page.locator('.set-row')
    const preview = page.locator('.night-brief')
    const wide = page.viewportSize()!.width >= 1180
    const open = async (view: string, who: number) => {
      await page.goto('about:blank')
      await n.visit(view, four[who])
      await expect(view === 'matches' ? tickets : rows).toBeVisible()
    }
    await open('matches', 2)
    await picture(page, 'one-proposal')
    await expect(tickets.locator('.ticket-top .grow > small').first()).toContainText('In review')
    const original = await n.read()
    await four[1].act({
      type: 'suggest',
      game,
      round: original.review!.at,
      score: parseScore('6-4 6-3'),
    })
    const both = await n.read()
    expect(both.review!.approved).toEqual([both.slots[0]])
    expect(both.review!.change!.approved).toEqual([both.slots[1]])
    for (const who of [2, 0]) {
      await open('matches', who)
      await picture(page, 'calendar-dispute-' + who)
      expect.soft(await tickets.locator('.ticket-top strong').textContent()).toBe('Two scores. One match.')
      if (wide) {
        expect.soft(await preview.locator('.court-print').count()).toBe(0)
        expect.soft(await preview.locator('.set-side[data-won]').count()).toBe(0)
      }
    }
    await open('matches/review', 2)
    await picture(page, 'results-dispute')
    expect.soft(await rows.locator('.set-side[data-won]').count()).toBe(0)
    expect.soft(await rows.locator('.set-outcome').textContent()).toBe('?')
    expect.soft(await rows.textContent()).toContain('Two scores. One match.')
    await rows.click()
    await expect(page.locator('.night-hook')).toBeVisible()
    await picture(page, 'match-dispute')
    const stamp = page.locator(':is(.night-hook, .night-match-plate, .match-corner) .court-print')
    expect.soft(await stamp.count()).toBe(0)
    const still = await n.read()
    expect(still.review).toEqual(both.review)
    expect(still.score).toEqual(original.score)
    for (const i of [2, 3, 1])
      await four[i].act({ type: 'approve', game, round: both.review!.change!.at, change: false })
    const final = await n.read()
    expect(confirmed(final, n.h.rt.now!())).toBe(true)
    expect(final.score).toEqual(original.score)
    expect(final.review!.change).toBeUndefined()
    await four[2].act({ type: 'revealResult', game, round: final.review!.at })
    await open('matches/results', 2)
    await picture(page, 'review-complete')
    await expect(rows.locator('.set-outcome')).toHaveText('W')
    await expect(rows.locator('.set-side[data-won] b')).toHaveText(['6', '6'])
    await expect(rows.locator('.set-side').first().locator('b')).toHaveText(['4', '3'])
  } finally {
    await n.close()
  }
})
