import { expect } from '@playwright/test'
import { it } from './intercepted'
import { playedNight } from './review-night'
import { HOUR } from '../shared/model'
import { parseScore } from '../shared/csv'
import { contrast, picture } from './readability'

const outcomes = [
  ['straight', '6-4 6-4', '4-6 4-6'],
  ['decider', '6-4 3-6 7-5', '4-6 6-3 5-7'],
  ['super', '6-4 3-6 [10-8]', '4-6 6-3 [8-10]'],
  ['timed', '6-4 4-1', '4-6 1-4'],
] as const

for (const [name, first, second] of outcomes)
  for (const index of [0, 2]) {
    it(name + ' result names the winning pair first, side ' + (index / 2 + 1), async ({ page }) => {
      const original = page.viewportSize()!
      const n = await playedNight(page)
      try {
        n.h.advance(38 * HOUR)
        const score = parseScore(index ? second : first, name === 'timed' ? 'yes' : 'no')
        const expected = parseScore(first, name === 'timed' ? 'yes' : 'no')
        await n.four[0].act({ type: 'score', game: n.game, score })
        if (index && name === 'straight') {
          await n.visit('match/' + n.game + '/score', n.four[index])
          await expect(page.locator('.score-stamps')).toBeVisible()
          await picture(page, 'before-agreement')
          await page.goto('about:blank')
        }
        for (let i = 1; i < 4; i++) await n.approve(i)
        const final = await n.read()
        expect(final.score).toEqual(score)
        const winner = n.four[index]
        await winner.act({ type: 'revealResult', game: n.game, round: final.review!.at })
        const group = (await winner.get()).board!.group
        const names = final.slots
          .slice(index, index + 2)
          .map((id) => group.players.find((p) => p.id === id)!.courtName)
        const stage = 'match/' + n.game
        await n.visit(stage + '/score', winner)
        const title = page.locator('.score-recap h1')
        await expect(title).toBeVisible()
        if (index && name === 'straight') {
          const badge = page.locator('dialog.medal-moment')
          await badge.getByRole('button', { name: 'Close', exact: true }).click()
          await expect(badge).toHaveCount(0)
          await expect(title).toBeInViewport({ ratio: 1 })
          await expect
            .poll(() =>
              title.evaluate((el) => {
                const { x, y, width, height } = el.getBoundingClientRect()
                return el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
              }),
            )
            .toBe(true)
        }
        await picture(page, 'final-result')
        expect
          .soft((await title.innerText()).toLowerCase())
          .toContain('you and ' + names[1]?.toLowerCase())
        const digits = expected.sets.map((p) => p.join('–')).join(', ')
        expect.soft(await page.locator('.recap-court .sr-only').textContent()).toBe(digits)
        expect.soft(await page.locator('.pad-duos b').first().innerText()).toBe(names.join('\n'))
        const lines = page.locator('.score-recap .fixed-set')
        for (let i = 0; i < expected.sets.length; i++) {
          expect
            .soft(await lines.nth(i).locator('b').allTextContents())
            .toEqual(expected.sets[i].map(String))
        }
        if (index && (name === 'straight' || name === 'decider')) {
          if (name === 'straight') expect.soft(await title.textContent()).not.toMatch(/4–6/)
          for (const lang of ['en', 'es', 'it', 'fr', 'pt', 'nl', 'de', 'sv', 'da', 'fi'] as const) {
            await page.evaluate((code) => localStorage.setItem('riot:language', code), lang)
            await page.reload()
            await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
            await expect(title).toBeVisible()
            await page.evaluate(() => document.fonts.ready.then(() => undefined))
            const mate = names[1]!
            const personal = {
              en: 'You and ' + mate + ' won',
              da: 'Du og ' + mate + ' vandt',
              nl: 'Jij en ' + mate + ' wonnen',
              pt: 'Tu e ' + mate + ' ganharam',
              sv: 'Du och ' + mate + ' vann',
              de:
                name === 'decider'
                  ? 'Du und ' + mate + ' habt in drei Sätzen gewonnen.'
                  : 'Du und ' + mate + ' habt gewonnen',
              es: mate + ' y tú habéis ganado',
              fi: 'Sinä ja ' + mate + ' voititte',
              fr: mate + ' et toi avez gagné',
              it: 'Tu e ' + mate + ' avete vinto',
            }
            expect.soft(await title.textContent(), lang).toContain(personal[lang])
            if (name === 'decider') {
              await page.setViewportSize({ width: 390, height: 844 })
              await picture(page, 'decider-' + lang)
              continue
            }
            await expect(title.locator('.set-total')).toHaveText(['6–4', '6–4'])
            for (const width of [320, 360, 375, 390, 412, 430]) {
              await page.setViewportSize({ width, height: 844 })
              const split = await title.evaluate((el) => {
                const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
                for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                  for (const match of (node.textContent ?? '').matchAll(/\d+[–-]\d+/g)) {
                    const range = document.createRange()
                    range.setStart(node, match.index!)
                    range.setEnd(node, match.index! + match[0].length)
                    if (range.getClientRects().length > 1) return true
                  }
                }
                return false
              })
              if (width === 390) await picture(page, 'set-total-' + lang)
              expect.soft(split, lang + ' ' + width).toBe(false)
            }
          }
          await page.setViewportSize(original)
          await page.evaluate(() => localStorage.setItem('riot:language', 'en'))
        }
        const loser = n.four[index ? 0 : 2]
        await loser.act({ type: 'revealResult', game: n.game, round: final.review!.at })
        await n.visit(stage, loser)
        const match = page.locator('.night-hook')
        await expect(match).toBeVisible()
        await picture(page, 'final-match')
        expect.soft(page.viewportSize()).toEqual(original)
        const words = (await match.locator('h1').innerText())
          .replaceAll('[', '')
          .replaceAll(']', '')
          .replace(/\s+/g, ' ')
        if (page.viewportSize()!.width >= 768) {
          expect.soft(words.toLowerCase()).toContain(names[0]!.toLowerCase())
          expect.soft(words.toLowerCase()).toContain(names[1]!.toLowerCase())
          const tile = page.locator('.match-stage .score-tile .fixed-set')
          for (const [i, set] of expected.sets.entries())
            expect.soft(await tile.nth(i).locator('b').allTextContents()).toEqual(set.map(String))
        } else expect.soft(words).toContain(digits.replaceAll(', ', ' '))
        expect((await n.read()).score).toEqual(score)
      } finally {
        await n.close()
      }
    })
  }

for (const colorScheme of ['light', 'dark'] as const)
  it(
    'changing a set keeps the labels legible and presents the new choice at the top in ' + colorScheme,
    async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto('/#demo/match/review/score')
      await page.getByText('No, it wasn’t', { exact: true }).click()
      const ratios = async (query: string) => {
        const labels = page.locator(query)
        await expect(labels.first()).toBeVisible()
        for (const label of await labels.all()) {
          const value = await contrast(label)
          console.log(colorScheme, page.viewportSize()!.width, query, value.toFixed(2))
          expect.soft(value).toBeGreaterThanOrEqual(4.5)
        }
      }
      await picture(page, 'which-set')
      await ratios('.wrong-set small')
      await page.locator('.wrong-set button').last().click()
      await page.getByRole('button', { name: '6–2', exact: true }).click()
      await page.getByRole('button', { name: 'Say it was 6–2', exact: true }).click()
      const title = page.locator('.score-compare h1')
      await expect(title).toBeVisible()
      await picture(page, 'two-scores')
      expect.soft(await page.evaluate(() => window.scrollY)).toBe(0)
      await expect.soft(title).toBeFocused()
      await expect.soft(page.locator('.book-end .set-top button').first()).toBeInViewport({ ratio: 1 })
      await expect(page.locator('.at-issue small')).toHaveText(['Set 2', 'Set 2'])
      await ratios('.at-issue small')
      await ratios('.shared-set small')
      await ratios('.score-source')
    },
  )

for (const colorScheme of ['light', 'dark'] as const) {
  it('the deciding set is a legible choice in ' + colorScheme, async ({ page }) => {
    const night = await playedNight(page)
    try {
      night.h.advance(38 * HOUR)
      await night.post('6-4 3-6 7-5')
      await page.emulateMedia({ colorScheme })
      await night.visit('match/' + night.game + '/score', night.four[1])
      await page.getByText('No, it wasn’t', { exact: true }).click()
      const labels = page.locator('.wrong-set small')
      await expect(labels).toHaveText(['Set 1', 'Set 2', 'Set 3'])
      const third = labels.last()
      await expect(third).toBeInViewport({ ratio: 1 })
      await picture(page, 'decider-' + colorScheme)
      const ratio = await contrast(third)
      console.log(colorScheme, page.viewportSize()!.width, 'Set 3', ratio.toFixed(2))
      expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
      await third.click()
      await expect(page.getByRole('button', { name: '6–2', exact: true })).toBeVisible()
    } finally {
      await night.close()
    }
  })
}
