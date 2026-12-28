import { expect, test, type Locator, type Page } from '@playwright/test'
import { contrast, picture } from './readability'

async function card(page: Page, person: Locator, name: string, keyboard: boolean) {
  const source = page.url()
  const hint = page.getByRole('tooltip')
  if (keyboard) {
    // Start at the ceremony entrance. The first row is already in view.
    // Do not scroll a focused keyboard target with a synthetic pointer.
    await expect(person).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Tab')
    await person.focus()
    await expect(person).toBeFocused()
  } else {
    await person.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await person.hover()
  }
  await expect(person).toHaveAttribute('aria-describedby', 'riot-form-hint')
  await expect(hint).toContainText('Recent form')
  await hint.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((animation) => animation.finished))
  })
  await expect(hint).toBeInViewport({ ratio: 1 })
  const surface = await hint.evaluate((el) => getComputedStyle(el).backgroundColor)
  const samples = hint.locator('b, strong, small, div:last-child > span:first-child, .form-dots > span')
  expect(await samples.count()).toBeGreaterThanOrEqual(5)
  const inks: [string, number][] = []
  for (const sample of await samples.all()) {
    const ink = await sample.evaluate((el) => getComputedStyle(el).color)
    const ratio = await contrast(sample)
    inks.push([ink, ratio])
  }
  console.log(name, surface, JSON.stringify(inks))
  await picture(page, name)
  expect.soft(Math.min(...inks.map(([, value]) => value)), name).toBeGreaterThanOrEqual(4.5)
  await page.keyboard.press('Escape')
  await expect(hint).toHaveCount(0)
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => done())))
  expect.soft(page.url(), 'First Escape dismisses just the player card').toBe(source)
  if (page.url() === source) {
    await expect(person).not.toHaveAttribute('aria-describedby', 'riot-form-hint')
    if (keyboard) await expect(person).toBeFocused()
  }
}

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(
    'player form stays readable over draw and regular views with ' + reducedMotion,
    async ({ page }) => {
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await page.emulateMedia({ colorScheme: 'light', reducedMotion })
      await page.goto('/#demo/cups/start')
      await button('Start a Mini Cup').click()
      await button('Start it and tell everyone').click()
      await button('Finish season').click()
      await expect(page.locator('.season-board')).toContainText('8 of 8 played')
      const message = page.locator('.one-message .toast')
      await expect(message).toHaveText('Demo results updated')
      await message.click()
      const table = page.url()
      await button('Champions').click()
      if (reducedMotion === 'no-preference') await button('Skip').click()
      await expect(button('Watch it again')).toBeVisible()
      const root = page.url()
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme, reducedMotion })
        const mode = colorScheme + '-' + reducedMotion
        await page.goto(root)
        await expect(page.locator('html')).toHaveAttribute(
          'data-theme',
          colorScheme === 'light' ? 'day' : 'night',
        )
        await expect(button('Watch it again')).toBeVisible()
        const winner = page.locator('.champion-deck .person-link').first()
        await card(page, winner, 'podium-' + mode, true)
        if (page.url() === root) {
          await expect(button('Watch it again')).toBeVisible()
          await page.keyboard.press('Escape')
          await expect(page).not.toHaveURL(root)
        }
        await page.goto(table)
        const next = page.locator('.season-identity .person-link[data-form-player]').first()
        await card(page, next, 'player-' + mode, false)
        await page.goto('/#demo/stats/pairs')
        await card(page, page.locator('.matrix-side[data-form-player=p0]'), 'pairs-' + mode, false)
      }
    },
  )
}

test('a stationary click does not become a hover when a player moves underneath it', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install({ time: new Date(2028, 0, 10, 10) })
  await page.goto('/#demo/stats/pairs')
  const person = page.locator('.matrix-side[data-form-player=p0]')
  const hint = page.getByRole('tooltip')
  await person.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.clock.pauseAt(new Date(2028, 0, 10, 10, 1))
  const box = (await person.boundingBox())!
  const point = {
    clientX: Math.round(box.x + box.width / 2),
    clientY: Math.round(box.y + box.height / 2),
  }
  // Replay the two events browsers can report at exactly the same coordinates
  // when a new scene arrives. The button under the mouse has changed.
  const press = (pointerType: string) =>
    page.locator('body').dispatchEvent('pointerdown', { ...point, pointerType, pointerId: 1 })
  async function move(pointerType: string, offset = 0, pointerId = 1) {
    await person.dispatchEvent('pointermove', {
      ...point,
      pointerType,
      pointerId,
      clientX: point.clientX + offset,
    })
    await page.clock.runFor(350)
  }

  await press('mouse')
  await move('mouse')
  await expect(hint).toHaveCount(0)
  await move('mouse', 1)
  await expect(hint).toContainText('Recent form')
  await page.keyboard.press('Escape')
  await expect(hint).toHaveCount(0)

  await press('touch')
  await move('touch')
  await expect(hint).toHaveCount(0)
  await move('mouse')
  await expect(hint).toBeVisible()
  await press('mouse')
  await move('pen')
  await expect(hint).toBeVisible()
  await press('pen')
  await move('mouse')
  await expect(hint).toBeVisible()
  await press('mouse')
  await move('mouse', 0, 2)
  await expect(hint).toBeVisible()
})

test('a keyboard hint survives unrelated pointer events until another player is chosen', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/stats/pairs')
  const players = page.locator('.matrix-side[data-form-player]')
  const first = players.first()
  const second = players.nth(1)
  await page.keyboard.press('Tab')
  await first.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(first).toBeInViewport({ ratio: 1 })
  await first.focus()
  await expect(first).toHaveAttribute('aria-describedby', 'riot-form-hint')

  // A change of scene can produce either event on the background without
  // the mouse ever being above the keyboard target.
  for (const event of ['pointerout', 'pointermove']) {
    await page.locator('body').dispatchEvent(event, { pointerType: 'mouse' })
    await expect(first).toBeFocused()
    await expect(first).toHaveAttribute('aria-describedby', 'riot-form-hint')
  }

  await second.hover()
  await expect(second).toHaveAttribute('aria-describedby', 'riot-form-hint')
  await expect(first).not.toHaveAttribute('aria-describedby', 'riot-form-hint')
  await page.mouse.move(5, 5)
  await expect(page.getByRole('tooltip')).toHaveCount(0)
})

test('Keyboard focus is visible on both podium surfaces', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.goto('/#demo/cups/start')
  await button('Start a Mini Cup').click()
  await button('Start it and tell everyone').click()
  await button('Finish season').click()
  await expect(page.locator('.season-board')).toContainText('8 of 8 played')
  await page.locator('.one-message .toast').click()
  await button('Champions').click()
  await expect(button('Watch it again')).toBeVisible()
  await page.keyboard.press('Tab')
  const players = page.locator('.champion-deck .person-link')
  await expect(players).toHaveCount(3)
  await expect(page.locator('.champion-deck [data-top]')).toHaveCount(2)
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      colorScheme === 'light' ? 'day' : 'night',
    )
    for (const [index, person] of (await players.all()).entries()) {
      await person.focus()
      await expect(person).toBeFocused()
      await expect(person).toBeInViewport({ ratio: 1 })
      const outline = await person.evaluate((el) => {
        const css = getComputedStyle(el)
        return { width: parseFloat(css.outlineWidth), style: css.outlineStyle, ink: css.outlineColor }
      })
      const ratio = await contrast(person, 'outline')
      console.log('Podium focus', colorScheme, index + 1, JSON.stringify(outline), ratio)
      expect.soft(outline.width).toBeGreaterThanOrEqual(2)
      expect.soft(outline.style).not.toBe('none')
      expect.soft(ratio).toBeGreaterThanOrEqual(3)
      await picture(page, 'podium-focus-' + colorScheme + '-' + (index + 1))
    }
  }
})
