import { expect } from '@playwright/test'
import { it } from './intercepted'
import { playedNight } from './review-night'
import { HOUR } from '../shared/model'
import { picture } from './readability'

for (const covered of [false, true])
  it(
    'pass totals stay private and align with the unsent score for ' +
      (covered ? 'a covered player' : 'the uncovered player'),
    async ({ page }) => {
      let game = ''
      const night = await playedNight(page, 4, (reply) => {
        if (!reply.board || !game) return
        reply.board.passes = { mine: covered, ready: { [game]: 3 } }
        if (!covered) reply.board.freeEnded = Date.UTC(2025, 0, 18, 12)
      })
      try {
        game = night.game
        night.h.advance(38 * HOUR)
        await night.visit('match/' + game)
        const press = (name: string) => page.getByRole('button', { name, exact: true }).first().click()
        await press('Add the score')
        await page.locator('.set-teams button').first().click()
        await press('6–2')
        await press('6–4')
        await press('Send it to the others')
        const passes = page.locator('.pass-ready')
        const headline = page.locator('.score-welcome h1')
        const intro = page.locator('.score-welcome .night-lead')
        const board = page.locator('.score-split .pad-sets')
        await expect(passes).toContainText('3 / 4')
        await expect(board).toContainText('2')
        const text = await intro.innerText()
        expect.soft(text).toContain(covered ? 'You’re covered.' : 'You need a pass')
        if (covered) expect.soft(text).not.toMatch(/need a pass|18 January/)
        else expect.soft(text).toContain('Your free month ended on 18 January.')
        for (const width of [390, 820, 1180, 1440]) {
          await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 })
          await picture(page, 'score-pass-' + width)
          const a = (await headline.boundingBox())!
          const b = (await passes.boundingBox())!
          const c = (await board.boundingBox())!
          if (width >= 820) {
            expect.soft(Math.abs(a.x - b.x), String(width)).toBeLessThanOrEqual(2)
            expect.soft(c.x, String(width)).toBeGreaterThanOrEqual(b.x + b.width)
          }
          expect
            .soft(await page.evaluate(() => document.documentElement.scrollWidth))
            .toBeLessThanOrEqual(width)
        }
        await press('Leave it for now')
        await night.visit('')
        await expect(page.locator('.main-body h1').first()).toBeVisible()
        await picture(page, 'draft-home')
        expect.soft(await page.locator('body').innerText()).toMatch(/your score’s waiting/i)
        expect((await night.read()).score).toBeUndefined()
      } finally {
        await night.close()
      }
    },
  )
