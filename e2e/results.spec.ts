import { test, expect } from '@playwright/test'

test('a late scroll notification cannot page a new search with the same result count', async ({
  page,
}) => {
  await page.addInitScript(() => {
    // The browser can deliver an already queued intersection after disconnect().
    const Observer = window.IntersectionObserver
    let hold = true
    window.IntersectionObserver = class extends Observer {
      constructor(onChange: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        super((entries, observer) => {
          const pending = entries.find(
            (e) =>
              e.isIntersecting &&
              e.target.closest('.past-book') &&
              e.target.textContent?.trim() === 'Load more',
          )
          if (hold && pending) {
            hold = false
            pending.target.setAttribute('data-pending-page', '')
            window.addEventListener('deliver-pending-page', () => onChange(entries, observer), {
              once: true,
            })
          } else onChange(entries, observer)
        }, options)
      }
    }
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/matches/results')
  const rows = page.locator('.set-row')
  const search = page.getByRole('searchbox', { name: 'Search results' })
  const load = page.getByRole('button', { name: 'Load more', exact: true })
  await expect(rows).toHaveCount(24)
  await load.scrollIntoViewIfNeeded()
  await expect(load).toHaveAttribute('data-pending-page', '')
  await page.keyboard.press('/')
  await expect(search).toBeFocused()
  await search.fill('Riverside')
  await expect(search).toHaveValue('Riverside')
  await page.evaluate(async () => {
    window.dispatchEvent(new Event('deliver-pending-page'))
    await new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok())))
  })
  await expect(rows).toHaveCount(24)
  await expect(search).toBeInViewport({ ratio: 0.95 })
  expect(
    await search.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el
    }),
  ).toBe(true)
  await load.scrollIntoViewIfNeeded()
  await expect(rows.nth(35)).toBeAttached()
})

test('search the whole score archive without sending the query, and return from a match with filters intact', async ({
  page,
}) => {
  const leaks: string[] = []
  page.on('request', (r) => {
    if (/riverside/i.test(r.url() + ' ' + r.postData())) leaks.push(r.url())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/matches/results')
  const query = page.getByRole('searchbox', { name: 'Search results' })
  const count = page.locator('.archive-bar [role=status]')
  const more = page.getByRole('button', { name: 'More filters' })
  const row = page.locator('.set-row')
  const dialog = page.getByRole('dialog')
  const save = dialog.getByRole('button', { name: /Show \d+ match/ })
  await expect(count).toHaveText('1–24 of 96 results')
  await row.nth(23).scrollIntoViewIfNeeded()
  await expect(row.nth(35)).toBeAttached()
  await page.keyboard.press('/')
  await expect(query).toBeFocused()
  await query.fill('Riverside')
  await expect(query).toBeFocused()
  await expect(count).toHaveText('1–24 of 96 results')
  await more.click()
  await dialog.getByLabel('Score status').selectOption('review')
  await save.click()
  await query.fill('RIVERSIDE Maya 1-6')
  await expect(count).toHaveText('1–1 of 1 result')
  await expect(row).toHaveCount(1)
  await expect(row).toContainText('In review')
  await expect(row).toContainText('Riverside Padel')
  await row.click()
  await expect(page).toHaveURL(/#demo\/match\/review/)
  await page.getByRole('button', { name: 'Back', exact: true }).first().click()
  await expect(query).toHaveValue('RIVERSIDE Maya 1-6')
  await expect(page).toHaveURL(/view=review/)
  await expect(row).toHaveCount(1)
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(query).toHaveValue('')
  await more.click()
  await expect(dialog.getByLabel('Score status')).toHaveValue('review')
  await dialog.getByLabel('Score status').selectOption('correction')
  await expect(save).toContainText('Show 0 matches')
  await save.click()
  await expect(row).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(count).toHaveText('1–24 of 96 results')
  for (const order of ['closest', 'most']) {
    await more.click()
    await dialog.getByLabel('Result order').selectOption(order)
    await save.click()
    await expect(page).toHaveURL(new RegExp('order=' + order))
    await expect(row).toHaveCount(24)
  }
  expect(page.url().toLowerCase()).not.toContain('riverside')
  expect(leaks).toEqual([])
})

test('select two players, restore the result address, and return to a late row with the keyboard', async ({
  page,
}) => {
  await page.goto('/#demo/matches/results')
  const more = page.getByRole('button', { name: 'More filters' })
  await more.click()
  const sheet = page.getByRole('dialog')
  const choice = sheet.locator('.face-choice button')
  await choice.nth(0).click()
  await choice.nth(2).click()
  const tally = sheet.getByRole('button', { name: /Show \d+ match/ })
  const amount = Number((await tally.innerText()).match(/\d+/)?.[0])
  expect(amount).toBeGreaterThan(0)
  await tally.click()
  await expect(more).toHaveText('2')
  const count = page.locator('.archive-bar [role=status]')
  await expect(count).toContainText('of ' + amount + ' result')
  await page.reload()
  await expect(count).toContainText('of ' + amount + ' result')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  const row = page.locator('.set-row')
  await row.nth(23).scrollIntoViewIfNeeded()
  await row.nth(33).focus()
  await page.keyboard.press('ArrowDown')
  await expect(row.nth(34)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/demo\/match\/demo-/)
  await page.goBack()
  await expect(row.nth(34)).toBeFocused()
  await expect(row.nth(34)).toBeInViewport()
})

test('date tickets put disputed results first and keep turn details one step away', async ({ page }) => {
  await page.goto('/#demo/matches')
  const tickets = page.locator('button.ticket-top')
  await expect(tickets.first()).toHaveAttribute('data-night', 'review')
  await tickets.first().focus()
  await page.keyboard.press('ArrowDown')
  await expect(tickets.nth(1)).toBeFocused()
  const rest = page.locator('.calendar-extras .turn-shortcut')
  await rest.click()
  const sheet = page.getByRole('dialog', { name: 'Who’s next for a rest' })
  await expect(sheet).toBeVisible()
  await expect(sheet.locator('.turn-order li')).toHaveCount(8)
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(rest).toBeFocused()
})
