import { expect, test } from '@playwright/test'
import { website } from '../shared/source'
import { flat, staticSite } from './match-site'

test('the phone menu opens before the script arrives and stays open when it takes over', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await flat(page)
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
  const questions = bar.locator('.rw-menu').getByRole('link', { name: 'Questions' })
  try {
    await page.goto(website, { waitUntil: 'commit' })
    await expect(page.locator('.rw[data-static]')).toBeVisible()
    await menu.click({ timeout: 5000 })
    await expect(questions).toBeVisible({ timeout: 2500 })
  } finally {
    release()
  }
  await expect(page.locator('.rw:not([data-static])')).toBeVisible()
  await expect(questions).toBeVisible()
  await questions.focus()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await expect(questions).toBeHidden()
  await menu.click({ timeout: 5000 })
  await questions.click()
  await expect(page).toHaveURL(website + '#faq')
  await expect(questions).toBeHidden()
  await expect(page.locator('[data-scene=faq]')).toBeInViewport()
  expect(errors).toEqual([])
})

test('the narrow menu works immediately after switching back from the desktop header', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await flat(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(website)
  const header = page.locator('.public-nav')
  await expect(header.getByRole('link', { name: 'Questions' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  const menu = header.getByRole('button', { name: 'Navigation' })
  await menu.click({ timeout: 5000 })
  const apps = header.locator('.rw-menu').getByRole('link', { name: 'The apps' })
  await expect(apps).toBeVisible()
  // The headings behind the menu must not bleed into the link labels.
  const panel = header.locator('.rw-menu-panel')
  expect(await panel.evaluate((el) => getComputedStyle(el).backgroundColor)).toMatch(/^rgb\(/)
  await apps.click()
  await expect(page).toHaveURL(website + '#apps')
  await expect(apps).toBeHidden()
  await expect(page.locator('[data-scene=apps]')).toBeInViewport()
  expect(errors).toEqual([])
})
