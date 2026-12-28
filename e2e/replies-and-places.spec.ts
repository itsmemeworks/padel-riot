import { test, expect, type Locator } from '@playwright/test'
import { players, fits } from './match-players'
import { contrast, picture } from './readability'
import { parseScore } from '../shared/csv'
import { shift } from '../shared/model'
import { playerColours } from '../shared/avatars'

test('a reserve can see their place on all three routes and still withdraw', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.act(0, {
      type: 'history',
      rows: s.roster.slice(0, 4).map((_, i) => ({
        booking: { ...s.booking, day: shift(s.booking.day, -10 - i) },
        slots: s.roster.filter((_, j) => i !== j),
        score: parseScore('6-4 6-3'),
      })),
    })
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 5; i++) await s.act(i, { type: 'answer', game, yes: true })
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: true })
    const match = (await s.get()).group.games.find((m) => m.id === game)!
    expect(match.slots).toHaveLength(4)
    expect(match.waiting).toHaveLength(1)
    const i = s.roster.indexOf(match.waiting[0])
    expect(i).toBe(4)
    const guest = await s.via(i, 'match/' + game)
    await guest.getByRole('button', { name: 'Just tell me' }).click()
    for (const [title, path, target] of [
      ['match', 'match/' + game, '.match-primary'],
      ['home', '', '.night-hook'],
      ['matches', 'matches', '.night-ticket-row'],
    ]) {
      await guest.goto(s.paths + path)
      await expect(guest.locator(target).first()).toBeVisible()
      await picture(guest, title)
      const text = await guest.locator('body').innerText()
      expect.soft(text, title).toMatch(/resting/i)
      expect.soft(text, title).toMatch(/first in reserve|reserve 1/i)
      expect.soft(text, title).not.toMatch(/you’re in|you four/i)
      await fits(guest)
    }
    await guest.goto(s.paths + 'match/' + game)
    await guest.locator('.match-primary').getByRole('button', { name: 'Can’t' }).click()
    await expect
      .poll(async () => (await s.get()).group.games.find((m) => m.id === game)!.waiting)
      .toHaveLength(0)
  } finally {
    await s.cleanup()
  }
})

test('new tickets offer two equally legible unselected answers at every width', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.act(0, { type: 'book', booking: s.booking })
    const guest = await s.via(1, 'matches')
    const reply = guest.locator('.night-ticket-row .rsvp')
    const yes = reply.getByRole('button', { name: 'I can', exact: true })
    const no = reply.getByRole('button', { name: 'I can’t', exact: true })
    for (const colorScheme of ['light', 'dark'] as const) {
      await guest.emulateMedia({ colorScheme })
      for (const width of [390, 820, 1180, 1440]) {
        await guest.setViewportSize({ width, height: width === 820 ? 1180 : 900 })
        await expect(yes).toHaveAttribute('aria-pressed', 'false')
        await expect(no).toHaveAttribute('aria-pressed', 'false')
        await picture(guest, 'answers-' + colorScheme + '-' + width)
        for (const button of [yes, no])
          expect.soft(await contrast(button), colorScheme + ' ' + width).toBeGreaterThanOrEqual(4.5)
        expect
          .soft(await yes.evaluate((b) => getComputedStyle(b).backgroundColor))
          .toBe(await no.evaluate((b) => getComputedStyle(b).backgroundColor))
        await fits(guest)
      }
    }
    await no.click()
    await expect(guest.locator('.night-ticket-row')).toContainText('Can’t play')
  } finally {
    await s.cleanup()
  }
})

// A solid colour check cannot see the grain. Remove only the ink while
// capturing the label and measure the pixels behind its actual text.
async function contrastOverGrain(label: Locator) {
  const png = await label.screenshot({
    scale: 'css',
    animations: 'disabled',
    style:
      '.gate-arrival :is(header p, button.btn) { -webkit-text-fill-color: transparent !important }',
  })
  return label.evaluate(async (node, data) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')!
    const light = (pixels: Uint8ClampedArray, offset = 0) => {
      const channel = (index: number) => {
        const n = pixels[offset + index] / 255
        return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2) + 0.05
    }
    ctx.fillStyle = getComputedStyle(node).color
    ctx.fillRect(0, 0, 1, 1)
    const ink = light(ctx.getImageData(0, 0, 1, 1).data)
    ctx.drawImage(image, 0, 0)
    const range = document.createRange()
    range.selectNodeContents(node)
    const box = node.getBoundingClientRect()
    let min = Infinity
    for (const r of range.getClientRects()) {
      const x = Math.ceil(r.left - box.left),
        y = Math.ceil(r.top - box.top)
      const w = Math.floor(r.right - box.left) - x,
        h = Math.floor(r.bottom - box.top) - y
      if (w <= 0 || h <= 0) continue
      const pixels = ctx.getImageData(x, y, w, h).data
      for (let i = 0; i < pixels.length; i += 4) {
        const bg = light(pixels, i)
        min = Math.min(min, Math.max(ink, bg) / Math.min(ink, bg))
      }
    }
    return Number.isFinite(min) ? min : 0
  }, png.toString('base64'))
}

test('the welcome and both actions stay readable on every player colour', async ({ page, browser }) => {
  const s = await players(browser, page, 6)
  try {
    const game = (await s.act(0, { type: 'book', booking: { ...s.booking, court: '3' } })).game!
    for (let i = 1; i <= 4; i++) await s.act(i, { type: 'answer', game, yes: true })
    const guest = await s.via(5, 'start')
    const gate = guest.locator('.gate-arrival')
    const title = gate.locator('h1')
    const welcome = gate.locator('header p')
    const yes = gate.locator('.rsvp button').first()
    const no = gate.getByRole('button', { name: 'Can’t make it' })
    await expect(no).toBeVisible()
    const home = gate.getByRole('button', { name: 'Go home' })
    const detail = gate.locator('.landing-booking p')
    await expect.soft(detail).toHaveText(/3\s*4 are in/)
    expect.soft(await detail.innerText()).toMatch(/3\n4 are in/)
    for (const colorScheme of ['dark', 'light'] as const) {
      await guest.emulateMedia({ colorScheme })
      const original = await gate.evaluate((node) =>
        (node as HTMLElement).style.getPropertyValue('--landing'),
      )
      await picture(guest, 'arrival-' + colorScheme)
      let worst = [Infinity, Infinity, Infinity, Infinity]
      let lowest = ''
      for (const rgb of playerColours) {
        await gate.evaluate(
          (node, colour) =>
            (node as HTMLElement).style.setProperty(
              '--landing',
              '#' + colour.toString(16).padStart(6, '0'),
            ),
          rgb,
        )

        const scores = await Promise.all([title, welcome, yes, no].map((el) => contrast(el)))
        if (scores[3] < worst[3]) lowest = '#' + rgb.toString(16).padStart(6, '0')
        worst = worst.map((v, j) => Math.min(v, scores[j]))
      }
      await gate.evaluate(
        (node, tint) => (node as HTMLElement).style.setProperty('--landing', tint),
        lowest,
      )
      await picture(guest, 'arrival-lowest-' + colorScheme)
      const intro = await contrastOverGrain(welcome)
      const decline = await contrastOverGrain(no)
      const more = await contrastOverGrain(home)
      console.log('Text over the court colour', colorScheme, lowest, intro, decline, more)
      for (const value of [intro, decline, more]) expect.soft(value).toBeGreaterThanOrEqual(4.5)
      if (await guest.evaluate(() => matchMedia('(hover: hover)').matches)) {
        await no.hover()
        expect.soft(await contrastOverGrain(no)).toBeGreaterThanOrEqual(4.5)
        await guest.mouse.move(0, 0)
      }
      await guest.evaluate(() => window.scrollTo(0, 0))
      expect.soft(worst[0], colorScheme + ' headline').toBeGreaterThanOrEqual(3)
      for (const n of worst.slice(1))
        expect.soft(n, colorScheme + ' copy and actions').toBeGreaterThanOrEqual(4.5)
      await gate.evaluate(
        (node, value) => (node as HTMLElement).style.setProperty('--landing', value),
        original,
      )
      await fits(guest)
    }
  } finally {
    await s.cleanup()
  }
})
