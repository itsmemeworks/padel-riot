import { test, expect } from '@playwright/test'

test('the signed-out privacy shortcut explains who sees an invite without reading the squad', async ({
  page,
}) => {
  let calls = 0
  await page.route('**/api/riot*', (r) => {
    calls++
    return r.fulfill({ json: { lobby: { operator: true, groups: [] } } })
  })
  await page.goto('/#about')
  await expect(page.getByRole('heading', { name: 'Who can see what.' })).toBeVisible()
  await expect(page.getByText('Someone with an invite')).toBeVisible()
  await expect(page.getByText('Ask whoever runs the server')).toBeVisible()
  await expect(page.locator('a[href="#delete-account"]')).toHaveCount(0)
  expect(calls).toBe(0)
  await page.getByRole('link', { name: /Back/ }).first().click()
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible()
})

test('the privacy summary also works before JavaScript or translations load', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  await page.goto('/#about')
  const notice = page.locator('noscript details[lang=en]')
  await expect(notice.locator('h2')).toBeVisible()
  await expect(notice.locator('h2')).toHaveText('Who can see what.')
  await expect(page.locator('noscript details[lang]')).toHaveCount(10)
  await expect(notice.locator('p').last()).toContainText('They hold the data, not Padel Riot.')
  await expect(notice.locator('p').last()).toHaveCSS(
    'color',
    await notice.evaluate((element) => getComputedStyle(element).color),
  )
  await page.locator('noscript details[lang=fi] summary').click()
  await expect(page.locator('noscript details[lang=fi] h2')).toBeVisible()
  await page.close()
})
