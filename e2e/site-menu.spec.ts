import { expect, test } from '@playwright/test'
import { website } from '../shared/source'
import { staticSite } from './match-site'

test('the phone menu opens before the script arrives and stays open when it takes over', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await page.setViewportSize({ width: 390, height: 844 })
  let release!: () => void
  const slow = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/assets/*.js', async (r) => {
    await slow
    await r.fallback()
  })
  const bar = page.locator('.public-nav')
  const menu = bar.getByRole('button', { name: 'Navigation' })
  const pricing = bar.getByRole('link', { name: 'Pricing' })
  try {
    await page.goto(website, { waitUntil: 'commit' })
    await expect(page.locator('.site[data-static]')).toBeVisible()
    await menu.click({ timeout: 5000 })
    await expect(pricing).toBeVisible({ timeout: 2500 })
  } finally {
    release()
  }
  await expect(page.locator('.site:not([data-static])')).toBeVisible()
  await expect(pricing).toBeVisible()
  await pricing.focus()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await expect(pricing).toBeHidden()
  await menu.click({ timeout: 5000 })
  await pricing.click()
  await expect(page).toHaveURL(website + '#hosting')
  await expect(pricing).toBeHidden()
  await expect(page.locator('#hosting')).toBeInViewport()
  expect(errors).toEqual([])
})

test('the narrow menu works immediately after switching back from the desktop header', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(website)
  const header = page.locator('.public-nav')
  await expect(header.getByRole('link', { name: 'Pricing' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  const menu = header.getByRole('button', { name: 'Navigation' })
  await menu.click({ timeout: 5000 })
  const poll = header.getByRole('link', { name: 'Find a time' })
  await expect(poll).toBeVisible()
  // The headings behind the menu must not bleed into the link labels.
  const panel = header.locator('.site-menu nav')
  const background = await panel.evaluate(
    (nav) => getComputedStyle(nav.closest('header')!).backgroundColor,
  )
  await expect(panel).toHaveCSS('background-color', background)
  await poll.click()
  await expect(page).toHaveURL(website + '#find-time')
  await expect(poll).toBeHidden()
  await expect(page.locator('#find-time')).toBeInViewport()
  expect(errors).toEqual([])
})
