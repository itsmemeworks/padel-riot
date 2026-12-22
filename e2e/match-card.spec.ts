import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { makeDemo } from '../shared/demo'
import { scoreLine } from '../shared/model'
import { resultMoment } from '../shared/moments'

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
  await page.getByRole('button', { name: mobile ? 'Compartir resultado' : 'Share result' }).click()
  const image = page.locator('.card-art img')
  await expect(image).toBeVisible()
  for (const player of players) expect(await image.getAttribute('alt')).toContain(player)
  await expect.poll(() => image.evaluate((n: HTMLImageElement) => n.naturalWidth)).toEqual(1080)
  const pixel = await image.evaluate((node: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1080
    const c = canvas.getContext('2d')!
    c.drawImage(node, 0, 0)
    return [320, 434, 607, 721].map((y) => {
      const colors = new Set()
      for (let i = -22; i < 22; i += 2)
        for (let j = -22; j < 22; j += 2) colors.add(c.getImageData(150 + i, y + j, 1, 1).data.join(','))
      return colors.size
    })
  })
  expect(Math.min(...pixel)).toBeGreaterThan(100)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  if (mobile) {
    await button('Compartir tarjeta').click()
    const [mime, bytes, url, text] = await page.evaluate(() => Reflect.get(window, '__file'))
    expect(mime).toBe('image/png')
    expect(bytes).toBeGreaterThan(20000)
    expect(url || text).toBe(false)
  }
  await button(mobile ? 'Copiar para WhatsApp' : 'Copy for WhatsApp').click()
  const copied = await page.evaluate(() => Reflect.get(window, '__copy'))
  for (const item of [...players, data]) expect(copied).toContain(item)
  for (const item of [game.venue, game.time, game.day, 'https:', g.id])
    expect(copied).not.toContain(item)
  const download = page.waitForEvent('download')
  await button(mobile ? 'Guardar tarjeta' : 'Save card').click()
  const path = info.outputPath('share-' + lang + '.png')
  await (await download).saveAs(path)
  const png = await readFile(path)
  expect(png.readUInt32BE(16)).toBe(1080)
  expect(png.readUInt32BE(20)).toBe(1080)
  await page.getByRole('switch', { name: mobile ? 'Nombres y avatares' : 'Names and avatars' }).click()
  await expect(image).toHaveAttribute('alt', /A1 & A2/)
  for (const player of players) expect(await image.getAttribute('alt')).not.toContain(player)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true)
})
