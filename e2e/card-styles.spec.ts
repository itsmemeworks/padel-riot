import { test, expect, type Page } from '@playwright/test'
import { examples, makeDemo } from '../shared/demo'
import { paint } from '../src/design'

const nightInk = paint.shareInk
  .slice(1)
  .match(/../g)!
  .map((pair) => Number.parseInt(pair, 16))

const first = makeDemo().group.games.find((m) => m.id.startsWith('demo-') && m.score)!
async function cardData(page: Page) {
  return page.evaluate(() => {
    const data = Reflect.get(window, 'lastCard')
    return data && { ink: data.ink, words: data.words.join(' ') }
  })
}

async function capturePoster(page: Page) {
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
          // Just above the wordmark, clear of the corner shadow and court lines.
          ink: Array.from(this.getContext('2d')!.getImageData(535, 3, 1, 1).data.slice(0, 3)),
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
}

for (const type of ['stats', 'match', 'wrapped']) {
  test(
    type + ' card uses the selected colours and removes personal captions and names from both exports',
    async ({ page }, info) => {
      await capturePoster(page)
      await page.goto('/?lang=en#demo/' + (type === 'match' ? 'match/' + first.id + '/share' : type))
      const btn = (label: string) => page.getByRole('button', { name: label, exact: true }).first()
      if (type === 'stats') await btn('Share card').click()
      if (type === 'wrapped') await btn('Yearly').click()
      if (type === 'match') {
        await expect(page.locator('.proof-stage img')).toBeVisible()
        const edit = await page.locator('.proof-adjust').isVisible()
        const menu = async () => {
          if (edit) await page.locator('.proof-adjust').click()
        }
        const close = async () => {
          if (edit) await page.locator('.proof-options footer button').click()
        }
        const alt = page.locator('.proof-stage img')
        await expect(alt).toBeVisible()
        const before = await cardData(page)
        await menu()
        await btn('Night').click()
        await expect.poll(async () => (await cardData(page)).ink).not.toEqual(before.ink)
        const night = await cardData(page)
        await btn('Vamos.').click()
        await expect.poll(async () => (await cardData(page)).words).toContain('Vamos.')
        expect((await cardData(page)).ink).toEqual(night.ink)
        await close()
        const copy = btn('Copy it as text')
        await copy.click()
        await expect.poll(() => page.evaluate(() => Reflect.get(window, 'cardCopy'))).toContain('Vamos.')
        const download = page.waitForEvent('download')
        await btn('Save the picture').click()
        await (await download).saveAs(info.outputPath('match-night.png'))
        await menu()
        const toggle = page.getByRole('switch', { name: 'Names and faces' })
        await toggle.click()
        await expect(btn('No words')).toHaveAttribute('aria-pressed', 'true')
        await expect.poll(async () => (await cardData(page)).words).not.toContain('Vamos.')
        await close()
        await copy.click()
        const privateCopy = await page.evaluate(() => Reflect.get(window, 'cardCopy'))
        for (const text of [privateCopy, (await cardData(page)).words])
          expect(text).not.toMatch(/Jay|Maya|Finn|Ruby|Liv|Nico|Max|Zoe|Vamos\.|https:|sample/)
        expect(privateCopy).toMatch(/Us.+Them/)
        await menu()
        await toggle.click()
        await expect(btn('No words')).toHaveAttribute('aria-pressed', 'true')
        await btn('Club colours').click()
        await close()
        await expect.poll(async () => (await cardData(page)).ink).toEqual(before.ink)
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        ).toBeLessThanOrEqual(0)
        return
      }
      const look = page.getByRole('group', { name: 'Card style' })
      const cap = page.getByRole('combobox', { name: 'Caption' })
      await expect(look).toBeVisible()
      await expect.poll(() => cardData(page)).toBeTruthy()
      const clubInk = (await cardData(page)).ink
      expect(clubInk).not.toEqual(nightInk)
      await look.getByRole('button', { name: 'Night' }).click()
      // Wait for the night render before inspecting the next
      // canvas. Their image decodes can otherwise finish in reverse order.
      await expect.poll(async () => (await cardData(page)).ink).toEqual(nightInk)
      await cap.selectOption('Vamos!')
      await expect.poll(async () => (await cardData(page))?.words).toContain('Vamos!')
      expect((await cardData(page)).ink).toEqual(nightInk)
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
        if (type !== 'wrapped') expect(text).toContain('Player 1')
      }
      await toggle.click()
      await expect(cap).toHaveValue('')
      await look.getByRole('button', { name: 'Club colours' }).click()
      await expect.poll(async () => (await cardData(page)).ink).toEqual(clubInk)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0)
    },
  )
}

test('a sixteen-player Cup exports the full table, even when names and photos are hidden', async ({
  page,
}, info) => {
  await capturePoster(page)
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/?lang=en#demo/settings')
  await page.getByLabel('Demo squad size').selectOption('16')
  await btn('Start fresh demo').click()
  await page
    .getByRole('alertdialog', { name: 'Start fresh demo' })
    .getByRole('button', { name: 'Start fresh demo', exact: true })
    .click()
  await expect(page.getByLabel('Demo player').locator('option')).toHaveCount(16)
  await btn('Cup').click()
  await btn('Start Mini Cup').click()
  await btn('Finish season').click()
  await expect(page.locator('.cup-banner')).toContainText('16 of 16 matches')
  const board = page.locator('.cup-board button.rank-row')
  await expect(board).toHaveCount(16)
  const share = btn('Share Cup table')
  await page.evaluate(() => document.fonts.ready)
  await share.evaluate((button) => {
    window.scrollBy({
      top: button.getBoundingClientRect().bottom - (innerHeight - 120),
      behavior: 'instant',
    })
  })
  const box = (await share.boundingBox())!
  const y = box.y + box.height / 2
  const x = box.x + box.width / 2
  expect(y).toBeGreaterThan(page.viewportSize()!.height - 160)
  if (info.project.name === 'mobile') await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  const preview = page.locator('.stat-share .poster-image img')
  await expect(preview).toBeVisible()
  // The preview must appear above the fixed navigation even if the action was
  // near the bottom of the screen. Changing the palette should not move it.
  await expect
    .poll(() =>
      preview.evaluate((img) => {
        const r = img.getBoundingClientRect()
        const nav = document.querySelector('.club-header .tab-bar')!.getBoundingClientRect()
        const head = document.querySelector('.club-header')!.getBoundingClientRect()
        // A desktop rail can extend below the preview without obscuring it.
        const covers = nav.left < r.right && nav.right > r.left
        const end = covers && nav.top > 0 && nav.top > head.bottom ? nav.top : innerHeight
        return r.top >= head.bottom - 1 && r.bottom <= end + 1
      }),
    )
    .toBe(true)
  const night = page.getByRole('button', { name: 'Night', exact: true })
  await night.scrollIntoViewIfNeeded()
  await night.click()
  const position = await page.evaluate(() => scrollY)
  await expect.poll(async () => (await cardData(page)).ink).toEqual(nightInk)
  expect(Math.abs((await page.evaluate(() => scrollY)) - position)).toBeLessThan(2)
  const toggle = page.getByRole('switch', { name: 'Names and avatars' })
  for (const personal of [true, false]) {
    if (!personal) await toggle.click()
    const shown = personal ? examples.map((p) => p.name) : examples.map((_, i) => 'Player ' + (i + 1))
    await expect.poll(async () => (await cardData(page))?.words).toContain(shown[15])
    await expect(preview).toBeVisible()
    const download = page.waitForEvent('download')
    await btn('Save card').click()
    await (await download).saveAs(info.outputPath(personal ? 'full-cup.png' : 'masked-cup.png'))
    await btn('Copy for WhatsApp').click()
    const copy = await page.evaluate(() => Reflect.get(window, 'cardCopy'))
    const alt = await preview.getAttribute('alt')
    for (const text of [copy, alt, (await cardData(page)).words]) {
      for (const name of shown) expect(text).toContain(name)
      if (!personal) {
        for (const { name } of examples) expect(text).not.toContain(name)
        expect(text).not.toMatch(/Thursday Club|https:|sample/)
      }
      expect(text?.match(/\d+ pts/g)).toHaveLength(16)
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0)
  }
})
