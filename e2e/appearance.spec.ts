import { expect, test, type Page } from '@playwright/test'
import { paint, avatarTint } from '../src/design'
import { players, fits } from './match-players'
import { contrast, contrastOverGrain, picture } from './readability'
import { makeDemo } from '../shared/demo'
import { confirmed } from '../shared/model'

async function appearance(page: Page, scheme: 'light' | 'dark') {
  const light = scheme === 'light'
  await expect(page.locator('.app').first()).toBeVisible()
  await expect(page.locator('.app').first()).toHaveClass(light ? /\bday\b/ : /^(?!.*\bday\b)/)
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute(
    'content',
    light ? paint.chalk : paint.night,
  )
}

test('fresh visits follow this device until a player chooses a theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/#create')
  await appearance(page, 'light')
  await expect(page.getByRole('button', { name: 'Dark mode', exact: true })).toBeVisible()
  await page.emulateMedia({ colorScheme: 'dark' })
  await appearance(page, 'dark')
  expect(await page.evaluate(() => localStorage.getItem('riot:dark'))).toBeNull()
  await page.getByRole('button', { name: 'Light mode', exact: true }).click()
  await appearance(page, 'light')
  await page.reload()
  await appearance(page, 'light')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.getByRole('button', { name: 'Dark mode', exact: true }).click()
  await page.goto('/#demo/stats')
  await appearance(page, 'dark')
  await page.reload()
  await appearance(page, 'dark')
})

test('blocked storage still respects the device and lets the player override it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Blocked')
      },
    }),
  )
  await page.goto('/#app')
  await appearance(page, 'light')
  const open = page.getByRole('button', { name: 'Appearance · Before you start', exact: true })
  await open.press('Enter')
  const sheet = page.getByRole('dialog', { name: 'Before you start', exact: true })
  const choices = sheet.getByRole('group', { name: 'Appearance' })
  const automatic = choices.getByRole('button', { name: 'Automatic' })
  const night = choices.getByRole('button', { name: 'Night', exact: true })
  await expect(automatic).toHaveAttribute('aria-pressed', 'true')
  await night.click()
  await expect(night).toHaveAttribute('aria-pressed', 'true')
  await appearance(page, 'dark')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.emulateMedia({ colorScheme: 'light' })
  await appearance(page, 'dark')
  await automatic.click()
  await expect(automatic).toHaveAttribute('aria-pressed', 'true')
  await appearance(page, 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await appearance(page, 'dark')
})

test('the recovery screen follows the same preference before the app loads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.route('**/assets/index-*.js', (route) => route.abort())
  await page.goto('/#app')
  await expect(page.getByRole('alert')).toBeVisible()
  await appearance(page, 'light')
  await page.evaluate(() => localStorage.setItem('riot:dark', '1'))
  await page.reload()
  await expect(page.getByRole('alert')).toBeVisible()
  await appearance(page, 'dark')
})

const sizes = [
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
  { width: 1440, height: 900 },
]
const themes = ['light', 'dark'] as const

test('the court name keeps navy text and a solid Shout button in both themes', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 2)
  try {
    const friend = await s.via(1, 'account/court-name')
    const frame = friend.locator('.confirm-name')
    await expect(frame.locator('h1')).toBeVisible()
    await expect(frame.locator('input').last()).toBeFocused()
    for (const colorScheme of themes)
      for (const size of sizes) {
        await friend.setViewportSize(size)
        await friend.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        const name = 'shout-' + colorScheme + '-' + size.width
        await picture(friend, name)
        const ratios = []
        for (const label of await frame.locator('header b,h1,p,label,small,input,.btn.primary').all()) {
          if (!(await label.isVisible())) continue
          const ratio = await contrast(label)
          ratios.push(ratio)
          expect
            .soft(ratio, name + ' ' + (await label.textContent()))
            .toBeGreaterThanOrEqual((await label.evaluate((el) => el.matches('h1'))) ? 3 : 4.5)
        }
        const edge = await contrast(frame.locator('.btn.primary'), 'fill')
        console.log(name, { ratios, edge })
        expect.soft(edge).toBeGreaterThanOrEqual(3)
        await fits(friend)
      }
    await frame.locator('.btn.primary').click()
    await expect(frame).toHaveCount(0)
  } finally {
    await s.cleanup()
  }
})

test('the eighth player can read the photo and catchphrase controls on their blue coin', async ({
  browser,
  page,
}) => {
  const owner = await browser.newPage()
  const s = await players(browser, owner, 7)
  try {
    await s.act(0, { type: 'book', booking: s.booking })
    await page.goto(s.invitation)
    await page.getByLabel('Your name').fill('Ivy')
    await page.getByRole('button', { name: 'Ask to join' }).click()
    await page.getByText('Make your coin while you wait').click()
    const gate = page.locator('.gate-coin')
    const photo = gate.getByRole('button', { name: 'Choose photo' })
    const notes = gate.locator('.waiting-profile small')
    const phrase = gate.getByRole('button', { name: 'My shout.' })
    await expect(photo).toBeVisible()
    await expect(notes).toHaveCount(2)
    await expect(phrase).toBeVisible()
    expect(await gate.evaluate((n) => getComputedStyle(n).getPropertyValue('--landing').trim())).toBe(
      avatarTint(7),
    )
    for (const colorScheme of themes) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      await page.evaluate(() => window.scrollTo(0, 0))
      await picture(page, 'coin-controls-' + colorScheme)
      const values = []
      for (const label of [photo, notes.first(), notes.last(), phrase]) {
        const ratio = await contrastOverGrain(label)
        values.push(ratio)
        expect.soft(ratio, await label.innerText()).toBeGreaterThanOrEqual(4.5)
      }
      console.log('Waiting coin controls', colorScheme, ...values)
      await fits(page)
    }
    await phrase.click()
    await expect(gate.getByLabel('Catchphrase', { exact: true })).toHaveValue('My shout.')
  } finally {
    await s.cleanup()
    await owner.close()
  }
})

test('the waiting coin matches its three previews, with a crop before saving', async ({
  browser,
  page,
}) => {
  const owner = await browser.newPage()
  const s = await players(browser, owner, 5)
  try {
    await s.act(0, { type: 'book', booking: s.booking })
    await page.goto(s.invitation)
    await page.getByLabel('Your name').fill('Noor')
    await page.getByRole('button', { name: 'Ask to join' }).click()
    await page.getByText('Make your coin while you wait').click()
    const big = page.locator('.waiting-coin > .avatar')
    await expect(big).toHaveText('N')
    const swatch = await page.evaluate((hex) => {
      const sample = document.createElement('b')
      sample.style.backgroundColor = hex
      return sample.style.backgroundColor
    }, avatarTint(5))
    for (const colorScheme of themes)
      for (const size of sizes) {
        await page.setViewportSize(size)
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        const name = 'coin-' + colorScheme + '-' + size.width
        await picture(page, name)
        const ratios = await contrast(big)
        const colours = await page
          .locator('.waiting-coin .avatar')
          .evaluateAll((coins) => coins.map((c) => getComputedStyle(c).backgroundColor))
        console.log(name, { ratios, colours })
        expect.soft(colours).toEqual([swatch, swatch, swatch, swatch])
        expect.soft(ratios).toBeGreaterThanOrEqual(4.5)
        await expect.soft(page.locator('.waiting-profile .avatar')).toHaveCount(0, { timeout: 150 })
        await fits(page)
      }
    const choose = page.getByRole('button', { name: 'Choose photo', exact: true })
    await expect(choose).toBeVisible({ timeout: 1500 })
    await choose.click()
    await page.locator('.photo-choice input[type=file]').setInputFiles('public/ball.webp')
    const crop = page.locator('.photo-crop canvas')
    await expect(crop).toBeFocused()
    await crop.press('+')
    await crop.press('ArrowLeft')
    await picture(page, 'waiting-crop')
    await page.getByRole('button', { name: 'Use this photo' }).click()
    await expect(big.locator('img')).toBeVisible()
    await page.getByRole('button', { name: 'That’s me' }).click()
    await expect(page.locator('.gate-box .avatar img')).toBeVisible()
    await picture(page, 'waiting-photo')
    await page.reload()
    await expect(page.getByText('Player photo ready')).toBeVisible()
    await expect(page.locator('.gate-box .avatar img')).toHaveCount(0)
    const { pending } = await s.get()
    expect(pending[0].hasPhoto).toBe(true)
  } finally {
    await s.cleanup()
    await owner.close()
  }
})

test('House rules and result sharing distinguish both switch states from the panel', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 2)
  try {
    const match = makeDemo().group.games.find(
      (m) => m.id.startsWith('demo-') && m.score && confirmed(m, Date.now()),
    )!
    for (const screen of ['house', 'proof']) {
      if (screen === 'house') await s.via(0, 'start/finish')
      else await page.goto('/?lang=en#demo/match/' + match.id + '/share')
      for (const size of sizes) {
        await page.setViewportSize(size)
        const adjust = page.locator('.proof-adjust')
        if (screen === 'proof' && size.width < 900) await adjust.click()
        const panel = page.locator(screen === 'house' ? '.house-toggles' : '.proof-menu')
        const toggle = panel.getByRole('switch').last()
        const track = toggle.locator('.switch')
        await expect(toggle).toBeVisible()
        if (screen === 'house') {
          const sides = await panel
            .getByRole('switch')
            .first()
            .evaluate((el) =>
              [getComputedStyle(el).paddingInlineStart, getComputedStyle(el).paddingInlineEnd].map(
                parseFloat,
              ),
            )
          expect.soft(Math.min(...sides)).toBeGreaterThanOrEqual(12)
        }
        for (const colorScheme of themes) {
          await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
          for (const on of [true, false]) {
            if ((await toggle.isChecked()) !== on) await toggle.click()
            await expect(toggle).toHaveAttribute('aria-checked', String(on))
            await toggle.scrollIntoViewIfNeeded()
            const name = [screen, size.width, colorScheme, on ? 'on' : 'off'].join('-')
            await picture(page, name)
            const fill = await contrast(track, 'fill')
            const knob = await contrast(track, 'knob')
            console.log(name, { fill, knob })
            expect.soft(fill, name + ' track').toBeGreaterThanOrEqual(3)
            expect.soft(knob, name + ' knob').toBeGreaterThanOrEqual(3)
            await fits(page)
          }
        }
        if (screen === 'proof' && size.width < 900)
          await page.getByRole('button', { name: 'Done', exact: true }).click()
      }
    }
  } finally {
    await s.cleanup()
  }
})
