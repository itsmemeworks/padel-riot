import { test, expect, type Page } from '@playwright/test'
import { makeDemo } from '../shared/demo'

const first = makeDemo().group.games.find((m) => m.id.startsWith('demo-') && m.score)!
async function cardData(page: Page) {
  return page.evaluate(() => {
    const data = Reflect.get(window, 'lastCard')
    return data && { ink: data.ink, words: data.words.join(' ') }
  })
}

for (const type of ['stats', 'match', 'wrapped']) {
  test(
    type + ' card uses the selected colours and removes personal captions and names from both exports',
    async ({ page }, info) => {
      await page.addInitScript(() => {
        // Check what was drawn on the actual export canvas, not just the preview's alt text.
        const written = new WeakMap<HTMLCanvasElement, string[]>()
        const fn = CanvasRenderingContext2D.prototype.fillText
        CanvasRenderingContext2D.prototype.fillText = function (...args: Parameters<typeof fn>) {
          const words = written.get(this.canvas) ?? []
          written.set(this.canvas, words)
          words.push(args[0])
          return fn.apply(this, args)
        }
        const blob = HTMLCanvasElement.prototype.toBlob
        HTMLCanvasElement.prototype.toBlob = function (...args: Parameters<typeof blob>) {
          if (this.width === 1080 && this.height >= 1080) {
            Reflect.set(window, 'lastCard', {
              ink: Array.from(this.getContext('2d')!.getImageData(3, 3, 1, 1).data.slice(0, 3)),
              words: written.get(this) ?? [],
            })
          }
          return blob.apply(this, args)
        }
        Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: { writeText: async (text: string) => Reflect.set(window, 'cardCopy', text) },
        })
      })
      await page.goto('/?lang=en#demo/' + (type === 'match' ? 'match/' + first.id + '/share' : type))
      const btn = (label: string) => page.getByRole('button', { name: label, exact: true }).first()
      if (type === 'stats') await btn('Share card').click()
      if (type === 'wrapped') await btn('Yearly').click()
      const look = page.getByRole('group', { name: 'Card style' })
      const cap = page.getByRole('combobox', { name: 'Caption' })
      await expect(look).toBeVisible()
      await expect.poll(() => cardData(page)).toBeTruthy()
      await look.getByRole('button', { name: 'Night' }).click()
      await cap.selectOption('Vamos!')
      await expect.poll(async () => (await cardData(page))?.words).toContain('Vamos!')
      expect(Math.max(...(await cardData(page)).ink)).toBeLessThan(50)
      const copy = btn(type === 'wrapped' ? 'Share recap' : 'Copy for WhatsApp')
      await copy.click()
      await expect.poll(() => page.evaluate(() => Reflect.get(window, 'cardCopy'))).toContain('Vamos!')
      const download = page.waitForEvent('download')
      await btn('Save card').click()
      await (await download).saveAs(info.outputPath(type + '-night.png'))
      const toggle = page.getByRole('switch', { name: 'Names and avatars' })
      await toggle.click()
      await expect(cap).toHaveCount(0)
      await expect.poll(async () => (await cardData(page)).words).not.toContain('Vamos!')
      await copy.click()
      const privateCopy = await page.evaluate(() => Reflect.get(window, 'cardCopy'))
      for (const text of [privateCopy, (await cardData(page)).words]) {
        expect(text).not.toMatch(/Jay|Maya|Finn|Ruby|Liv|Nico|Max|Zoe|Vamos!|https:|sample/)
        if (type !== 'wrapped') expect(text).toContain(type === 'match' ? 'A1' : 'Player 1')
      }
      await toggle.click()
      await expect(cap).toHaveValue('')
      await look.getByRole('button', { name: 'Club colours' }).click()
      await expect.poll(async () => Math.max(...(await cardData(page)).ink)).toBeGreaterThan(50)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0)
    },
  )
}
