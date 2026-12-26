import { test, expect, type Page } from '@playwright/test'
import { examples, makeDemo } from '../shared/demo'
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
      if (type !== 'match') await page.locator('.head-tools .q-tool:has(.lucide-share-2)').click()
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
      const sheet = page.locator('.q-picture')
      const look = sheet.getByRole('group', { name: 'Colour' })
      const cap = sheet.getByRole('combobox', { name: 'Caption' })
      await expect(look).toBeVisible()
      await expect(sheet.locator('.q-print img')).toBeVisible()
      const clubInk = (await cardData(page)).ink
      await look.getByRole('button', { name: 'Night' }).click()
      await expect.poll(async () => (await cardData(page)).ink).not.toEqual(clubInk)
      const night = (await cardData(page)).ink
      expect(night[0]).toBeLessThan(48)
      expect(night[2]).toBeGreaterThan(night[0])
      await cap.selectOption('Vamos!')
      await expect.poll(async () => (await cardData(page)).words).toContain('Vamos!')
      expect((await cardData(page)).ink).toEqual(night)
      const copy = sheet.getByRole('button', { name: 'Words' })
      await copy.click()
      await expect.poll(() => page.evaluate(() => Reflect.get(window, 'cardCopy'))).toContain('Vamos!')
      const download = page.waitForEvent('download')
      await btn('Download it').click()
      await (await download).saveAs(info.outputPath(type + '-night.png'))
      const toggle = sheet.getByRole('switch', { name: /Names/ })
      await toggle.click()
      const faces = sheet.getByRole('switch', { name: /Faces/ })
      if ((await faces.getAttribute('aria-checked')) === 'true') await faces.click()
      await expect(cap).toHaveCount(0)
      await expect.poll(async () => (await cardData(page)).words).not.toContain('Vamos!')
      await copy.click()
      const privateCopy = await page.evaluate(() => Reflect.get(window, 'cardCopy'))
      const print = await cardData(page)
      for (const text of [privateCopy, print.words])
        expect(text).not.toMatch(/Jay|Maya|Finn|Ruby|Liv|Nico|Max|Zoe|Vamos!|https:|sample/)
      expect(print.words).toMatch(/Player [1-9]/)
      expect(privateCopy).toContain(type === 'wrapped' ? 'Player ' : 'A padel club, in numbers.')
      await toggle.click()
      await expect(cap).toHaveValue('')
      await look.getByRole('button', { name: type === 'wrapped' ? 'Lilac' : 'Club colours' }).click()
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
  await page.goto('/#demo/cups/start')
  await btn('Start a Mini Cup').click()
  await btn('Start it and tell everyone').click()
  await btn('Finish season').click()
  await expect(page.locator('.season-board')).toContainText('16 of 16 played')
  const share = btn('Share Cup table')
  await share.scrollIntoViewIfNeeded()
  if (info.project.name === 'mobile') await share.tap()
  else await share.click()
  const preview = page.locator('.poster-export .league-card img')
  await expect(preview).toBeInViewport({ ratio: 0.92 })
  await btn('Tall, everyone').click()
  await expect(preview).toHaveAttribute('height', '1920')
  await expect.poll(async () => (await cardData(page))?.words).toContain(examples[15].name)
  const before = await cardData(page)
  const position = await page.evaluate(() => scrollY)
  await btn('Night').click()
  await expect.poll(async () => (await cardData(page)).ink).not.toEqual(before.ink)
  expect(Math.abs((await page.evaluate(() => scrollY)) - position)).toBeLessThan(2)
  const toggle = page.getByRole('switch', { name: 'Names and faces' })
  for (const personal of [true, false]) {
    if (!personal) await toggle.click()
    const shown = personal ? examples.map((p) => p.name) : examples.map((_, i) => 'Player ' + (i + 1))
    await expect.poll(async () => (await cardData(page))?.words).toContain(shown[15])
    await expect(preview).toBeVisible()
    const download = page.waitForEvent('download')
    await btn('Save the picture').click()
    await (await download).saveAs(info.outputPath(personal ? 'full-cup.png' : 'masked-cup.png'))
    await btn('Copy it as text').click()
    const copy = await page.evaluate(() => Reflect.get(window, 'cardCopy'))
    const alt = await preview.getAttribute('alt')
    const drawn = (await cardData(page)).words
    for (const text of [copy, alt, drawn]) {
      for (const name of shown) expect(text).toContain(name)
      if (!personal) {
        for (const { name } of examples) expect(text).not.toContain(name)
        expect(text).not.toMatch(/Thursday Club|https:|sample/)
      }
      if (text === drawn) {
        const totals = Array.from(copy.matchAll(/\b(\d+) pts/g), (m: any) => m[1])
        expect(totals).toHaveLength(16)
        expect(Array.from(drawn.matchAll(/\b\d+ played (\d+)/g), (m: any) => m[1])).toEqual(totals)
      } else expect(text?.match(/\d+ pts/g)).toHaveLength(16)
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0)
  }
})
