import { expect, test, type Page } from '@playwright/test'
import { paint } from '../src/design'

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
  await page.getByRole('button', { name: 'Dark mode', exact: true }).click()
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.emulateMedia({ colorScheme: 'light' })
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
