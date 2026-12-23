import { test, expect } from '@playwright/test'

test('a stalled animation still reveals the locked four, with a real pause and replay', async ({
  page,
}) => {
  await page.clock.install()
  await page.goto('/')
  const start = page.getByRole('button', { name: 'Play the draw', exact: true })
  await expect(start).toBeVisible()
  // Background WebKit pages can stop receiving animation frames entirely.
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0
  })
  await start.evaluate((button: HTMLButtonElement) => button.click())
  const dialog = page.getByRole('dialog', { name: 'Line-up draw' })
  const press = async (name: string) =>
    dialog.getByRole('button', { name, exact: true }).evaluate((el: HTMLButtonElement) => el.click())
  const four = dialog.locator('.draw-who.landed b')
  await press('Pause draw')
  await expect(dialog.getByLabel('Resume draw')).toBeVisible()
  await page.clock.fastForward(15000)
  await expect(four).toHaveCount(0)
  await press('Resume draw')
  await expect(dialog.getByLabel('Pause draw')).toBeVisible()
  await page.clock.fastForward(15000)
  await expect(four).toHaveCount(4, { timeout: 2000 })
  const names = await four.allTextContents()
  // The portrait and the stamp are both spans. Only the stamp should be offset.
  const centers = await dialog.locator('.bench-payoff').evaluate((panel) => {
    for (const track of panel.getAnimations({ subtree: true })) track.finish()
    const x = (el: Element) => {
      const r = el.getBoundingClientRect()
      return r.x + r.width / 2
    }
    return ['.bench-photo .avatar', '.bench-stamp'].map((s) =>
      Math.abs(x(panel.querySelector(s)!) - x(panel)),
    )
  })
  for (const offset of centers) expect(offset).toBeLessThan(1)
  await press('Replay')
  await expect(four).toHaveCount(0)
  await page.clock.fastForward(15000)
  await expect(four).toHaveText(names, { timeout: 2000 })
})

test('the pair draw rolls complete faces into the window and stops on the recorded players', async ({
  page,
}) => {
  await page.goto('/#draw')
  const film = page.locator('.arena-overlay')
  await page.getByRole('button', { name: 'Who plays with who?', exact: true }).click()
  await page.getByRole('button', { name: 'Draw teams', exact: true }).click()
  await expect(film.locator('.reel-drum')).toHaveCount(2)
  await film.getByLabel('Pause draw').evaluate((el: HTMLButtonElement) => el.click())
  const progress = await film
    .locator('.show-progress')
    .evaluate(
      (bar) => bar.firstElementChild!.getBoundingClientRect().width / bar.getBoundingClientRect().width,
    )
  expect(progress).toBeGreaterThan(0.5)
  expect(progress).toBeLessThan(1)
  // The spinning faces are decorative. Compare the actual portraits against
  // the first tile in each reel, which is where that reel must land.
  const portraits = () =>
    film
      .locator('.jersey')
      .evaluateAll((els) =>
        els.map((e) => e.querySelector<HTMLElement>('.avatar')!.style.backgroundPosition),
      )
  const expectedPortraits = await portraits()
  expect(expectedPortraits).toHaveLength(4)
  expect(new Set(expectedPortraits).size).toBe(4)
  const snapshot = await film
    .locator('.reel-window')
    .first()
    .evaluate(async (windowEl) => {
      const faces = Array.from(windowEl.querySelectorAll<HTMLElement>('.reel-tile'))
      const spins = faces.map((e) => e.getAnimations()[0])
      await Promise.all(spins.map((s) => s.ready))
      const b = windowEl.getBoundingClientRect()
      const samples = []
      // Sample the paused animation in order, including the gaps between players.
      for (let frame = 0; frame <= 48; frame++) {
        for (const a of spins) a.currentTime = (Number(a.effect!.getTiming().duration) * frame) / 48
        const points = faces.map((f) => {
          const r = f.getBoundingClientRect()
          return {
            center: (r.top + r.height / 2 - b.top) / b.height,
            height: r.height / b.height,
            upright: new DOMMatrix(getComputedStyle(f).transform).m22 > 0,
          }
        })
        samples.push(points)
      }
      return { paused: spins.every((a) => a.playState === 'paused'), samples }
    })
  expect(snapshot.paused).toBeTruthy()
  for (const [i, row] of snapshot.samples.entries()) {
    expect(row.every((r) => r.upright)).toBeTruthy()
    expect(row.some((r) => r.center >= -0.02 && r.center <= 1.02 && r.height > 0.86)).toBeTruthy()
    if (i) expect(row.every((r, j) => r.center >= snapshot.samples[i - 1][j].center - 0.01)).toBeTruthy()
  }
  expect(snapshot.samples.at(-1)![0].center).toBeCloseTo(0.5, 2)
  await film.getByLabel('Resume draw').click()
  const landed = film.locator('.jersey.latched b')
  await expect(landed).toHaveCount(4)
  expect(await portraits()).toEqual(expectedPortraits)
  const expected = await film
    .locator('.jersey.latched .avatar')
    .evaluateAll((els) => els.map((el) => el.getAttribute('aria-label') || ''))
  expect(expected.every(Boolean)).toBeTruthy()
  await expect(landed).toHaveText(expected)
  await film.getByRole('button', { name: 'Replay' }).click()
  await film.getByRole('button', { name: 'Skip animation' }).click()
  await expect(film.locator('.jersey.latched b')).toHaveText(expected)
  expect(await portraits()).toEqual(expectedPortraits)
})

test('the phone banner holds its place while the page scrolls and respects manual pause', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Touch scrolling')
  await page.goto('/')
  const bar = page.locator('.tape')
  await bar.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const info = await bar.evaluate(async (el) => {
    await document.fonts.ready
    const wait = () => new Promise((r) => requestAnimationFrame(r))
    const left = () => el.firstElementChild!.getBoundingClientRect().left
    const positions = []
    for (let i = 0; i < 13; i++) {
      window.scrollBy({ top: 4, behavior: 'instant' })
      await wait()
      if (i >= 5) positions.push(left())
    }
    return { change: Math.max(...positions) - Math.min(...positions), last: left() }
  })
  expect(info.change).toBeLessThan(1)
  await expect
    .poll(() => bar.evaluate((e) => e.firstElementChild!.getBoundingClientRect().left))
    .toBeLessThan(info.last - 1)
  // A player may hold a finger down to read, even when scrolling has stopped.
  await bar.dispatchEvent('touchstart', { touches: [{ identifier: 1, clientX: 17, clientY: 10 }] })
  await expect(bar).toHaveAttribute('data-scrolling')
  const offset = () => bar.evaluate((e) => e.firstElementChild!.getBoundingClientRect().left)
  // The held strip snaps to a physical pixel. WebKit can still report the
  // last compositor frame just after touchstart. Verify the actual snap first.
  const held = await bar.evaluate(
    (e) => e.getBoundingClientRect().left + parseFloat(e.style.getPropertyValue('--hold-x')),
  )
  await expect.poll(offset).toBeCloseTo(held, 2)
  const anchor = await offset()
  await page.waitForTimeout(330)
  expect(await offset()).toBe(anchor)
  await bar.dispatchEvent('touchcancel', { touches: [] })
  await expect.poll(offset).toBeLessThan(anchor - 1)
  await page.getByLabel('Pause page animations').evaluate((e: HTMLButtonElement) => e.click())
  await expect
    .poll(() => bar.evaluate((e) => e.firstElementChild!.getAnimations()[0].playState))
    .toBe('paused')
})
