import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { makeDemo } from '../shared/demo'
import { scoreLine } from '../shared/model'
import { resultMoment } from '../shared/moments'
import { players, fits } from './match-players'
import { picture } from './readability'

test('WhatsApp preview contains the four players and score, with local masking and a desktop fallback', async ({
  page,
}, info) => {
  const mobile = info.project.name === 'mobile'
  const { group: g } = makeDemo()
  const game = g.games.find(
    (m) => m.id.startsWith('demo-') && m.score && resultMoment(m.score).reason === 'comeback',
  )!
  const players = game.slots.map((id) => g.players.find((p) => p.id === id)!.name)
  const data = scoreLine(game.score!)
  await page.addInitScript(
    ({ mobile }) => {
      // Locate all four portraits from their draw coordinates so this assertion
      // also works with the camera's non-uniform perspective.
      const original = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function (
        this: CanvasRenderingContext2D,
        ...args: Parameters<typeof original>
      ) {
        if (this.canvas.width === 1080 && args.length === 9) {
          const [, , , , , x, y, w, h] = args
          const pt = this.getTransform().transformPoint({ x: x + w / 2, y: y + h / 2 })
          const points = Reflect.get(window, 'portraitPoints') ?? []
          points.push([pt.x, pt.y])
          Reflect.set(window, 'portraitPoints', points)
        }
        return Reflect.apply(original, this, args)
      } as typeof original
      const record = (what: string, value: unknown) => Reflect.set(window, what, value)
      Object.defineProperty(navigator, 'canShare', { value: () => mobile })
      Object.defineProperty(navigator, 'share', {
        value: mobile
          ? async (payload: ShareData) =>
              record('__file', [
                payload.files?.[0].type,
                payload.files?.[0].size,
                !!payload.url,
                !!payload.text,
              ])
          : undefined,
      })
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text: string) => record('__copy', text) },
      })
    },
    { mobile },
  )
  const lang = mobile ? 'es' : 'en'
  await page.goto('/?lang=' + lang + '#demo/match/' + game.id)
  const [compact, wide] = mobile
    ? ['Compartir resultado', 'Enviar la prueba']
    : ['Share result', 'Send the proof']
  const name = page.viewportSize()!.width >= 768 ? wide : compact
  await page.getByRole('button', { name, exact: true }).click()
  await expect(page).toHaveURL(/\/share$/)
  const image = page.locator('.card-art img')
  await expect(image).toBeVisible()
  for (const player of players) expect(await image.getAttribute('alt')).toContain(player)
  await expect.poll(() => image.evaluate((n: HTMLImageElement) => n.naturalWidth)).toEqual(1080)
  const pixel = await image.evaluate((node: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1080
    const c = canvas.getContext('2d')!
    c.drawImage(node, 0, 0)
    const points: [number, number][] = Reflect.get(window, 'portraitPoints') ?? []
    return points.slice(-4).map(([x, y]) => {
      const colors = new Set()
      for (let i = -22; i < 22; i += 2)
        for (let j = -22; j < 22; j += 2) colors.add(c.getImageData(x + i, y + j, 1, 1).data.join(','))
      return colors.size
    })
  })
  expect(pixel).toHaveLength(4)
  expect(Math.min(...pixel)).toBeGreaterThan(100)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  if (mobile) {
    await button('Enviar').click()
    const [mime, bytes, url, text] = await page.evaluate(() => Reflect.get(window, '__file'))
    expect(mime).toBe('image/png')
    expect(bytes).toBeGreaterThan(20000)
    expect(url || text).toBe(false)
  }
  await button(mobile ? 'Copiar como texto' : 'Copy it as text').click()
  const copied = await page.evaluate(() => Reflect.get(window, '__copy'))
  for (const item of [...players, data]) expect(copied).toContain(item)
  for (const item of [game.venue, game.time, game.day, 'https:', g.id])
    expect(copied).not.toContain(item)
  const download = page.waitForEvent('download')
  await button(mobile ? 'Guardar imagen' : 'Save the picture').click()
  const path = info.outputPath('share-' + lang + '.png')
  await (await download).saveAs(path)
  const png = await readFile(path)
  expect(png.readUInt32BE(16)).toBe(1080)
  expect(png.readUInt32BE(20)).toBe(1080)
  const adjust = page.locator('.proof-adjust')
  const edit = await adjust.isVisible()
  if (edit) await adjust.click()
  await page.getByRole('switch', { name: mobile ? 'Nombres y caras' : 'Names and faces' }).click()
  if (edit) await page.locator('.proof-options footer button').click()
  await expect(image).toHaveAttribute('alt', mobile ? /Nosotros.+Ellos/ : /Us.+Them/)
  for (const player of players) expect(await image.getAttribute('alt')).not.toContain(player)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true)
})

test('Match tabs are centred, Court 2 is named and past-result rows stay within the card', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 6)
  try {
    const game = (await s.act(0, { type: 'book', booking: { ...s.booking, court: '2' } })).game!
    await s.via(0, 'matches')
    const tabs = page.getByRole('group', { name: 'Match list' }).first()
    await expect(tabs).toBeVisible()
    await picture(page, 'match-tabs')
    for (const label of ['Coming up', 'Results']) {
      const offset = await tabs.getByRole('button', { name: label }).evaluate((button) => {
        const range = document.createRange()
        range.selectNodeContents(button)
        const text = range.getBoundingClientRect(),
          box = button.getBoundingClientRect()
        return Math.abs(text.x + text.width / 2 - box.x - box.width / 2)
      })
      expect.soft(offset).toBeLessThanOrEqual(1.5)
    }
    await expect.soft(page.locator('main')).toContainText('Court 2', { timeout: 500 })
    await page.goto(s.paths + 'match/' + game)
    await expect(page.locator('.night-hook')).toBeVisible()
    await picture(page, 'court-number')
    await expect.soft(page.locator('.night-hook')).toContainText(/Harbour, Court 2/, { timeout: 500 })
    expect((await s.get()).group.games.find((m) => m.id === game)?.court).toBe('2')
    await page.goto(s.paths + 'history/manual')
    const card = page.locator('.past-record .ticket-ways').first()
    const row = card.locator('button').first()
    await row.focus()
    await picture(page, 'past-row')
    await expect.soft(card).toHaveCSS('overflow', 'clip', { timeout: 500 })
    await expect.soft(row).toHaveCSS('outline-offset', '-4px', { timeout: 500 })
    await row.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await fits(page)
  } finally {
    await s.cleanup()
  }
})
