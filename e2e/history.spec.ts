import { test, expect } from '@playwright/test'

test('ten seasons stay navigable, from a filtered result back to the same page and year in stats', async ({
  page,
}) => {
  test.slow()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/admin')
  await page.getByRole('button', { name: 'Add ten years of results' }).click()
  await page.getByRole('button', { name: 'Browse by year' }).click()
  const list = page.locator('.set-row')
  const count = page.locator('.archive-bar [role=status]')
  await expect(count).toHaveText('1–24 of 1,040 results')
  await expect(list).toHaveCount(24)
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const award = page.locator('dialog.medal-moment')
  await award.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(award).toHaveCount(0)
  // Start at the oldest result without rendering 1,040 cards at once.
  await click('More filters')
  const dialog = page.getByRole('dialog')
  const years = dialog.getByRole('button', { name: /^\d{4}$/ })
  const labels = await years.allTextContents()
  expect(labels.length).toBeGreaterThanOrEqual(10)
  const chosen = labels[3]
  const show = dialog.getByRole('button', { name: /^Show / })
  const order = page.getByLabel('Result order')
  await order.selectOption('oldest')
  await show.click()
  await expect(list.first()).toContainText(labels.at(-1)!)
  await click('More filters')
  await click(chosen)
  const inYear = Number((await show.innerText()).match(/\d+/)?.[0])
  expect(inYear).toBeGreaterThan(90)
  const face = dialog.locator('.face-choice button').nth(1)
  const player = (await face.innerText()).trim()
  await face.click()
  await expect(face).toHaveAttribute('aria-pressed', 'true')
  await show.click()
  await expect(list.first()).toContainText(chosen)
  await list.last().scrollIntoViewIfNeeded()
  await expect(list.nth(30)).toBeAttached()
  const original = page.url()
  const item = list.nth(30)
  const match = await item.getAttribute('data-night')
  await expect(item).toContainText(chosen)
  await expect(item).toContainText(player)
  await item.click()
  await expect(page).toHaveURL(/#demo\/match\/decade-/)
  await page.getByRole('button', { name: 'Back', exact: true }).first().click()
  await expect(page).toHaveURL(original)
  await expect(item).toHaveAttribute('data-night', match!)
  await expect(item).toBeInViewport()
  await page.reload()
  await expect(list.first()).toContainText(player)
  await expect(list.first()).toContainText(chosen)
  await click('More filters')
  await expect(dialog.getByRole('button', { name: chosen })).toHaveAttribute('aria-pressed', 'true')
  await expect(face).toHaveAttribute('aria-pressed', 'true')
  await expect(order).toHaveValue('oldest')
  await page.keyboard.press('Escape')
  await click('Stats')
  const period = page.getByRole('button', { name: /Stats period/ })
  const played = page.getByRole('slider', { name: 'Rankings after match' })
  await expect(played).toHaveValue('1040')
  await period.click()
  await page.getByRole('menuitemradio', { name: new RegExp(chosen) }).click()
  await expect(played).toHaveValue(String(inYear))
  await period.click()
  await page.getByRole('menuitemradio', { name: /All time/ }).click()
  await expect(played).toHaveValue('1040')
  expect(errors).toEqual([])
})

test('a batch across years opens in its own paged list and stays selected on return', async ({
  page,
}) => {
  await page.goto('/#demo/history')
  const header =
    'Date,Time,Minutes,Venue,Court,Player A1,Player A2,Player B1,Player B2,Score,Timed,Playtomic'
  const dates = [
    ...Array.from({ length: 25 }, (_, i) => '2018-01-' + String(i + 1).padStart(2, '0')),
    '2019-01-01',
  ]
  const rows = dates.map((day) => day + ',10:45,90,Northside,3,Maya,Finn,Ruby,Jay,6-3 4-6 [10-8],no,')
  await page.locator('.past-drop').click()
  await page.getByLabel('Or paste the rows').fill([header, ...rows].join('\n'))
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Review results')
  await click('Bring in 26 matches')
  await expect(page.locator('.past-tally')).toContainText('In total122')
  await click('Look through them')
  await expect(page.locator('.import-result')).toContainText('This import · 26 results')
  const count = page.locator('.archive-bar [role=status]')
  const games = page.locator('.set-row')
  await expect(count).toHaveText('1–24 of 26 results')
  await expect(games).toHaveCount(24)
  await expect(games.first()).toContainText('2019')
  await games.last().scrollIntoViewIfNeeded()
  await expect(games).toHaveCount(26)
  const pageTwo = page.url()
  await games.last().click()
  await page.getByRole('button', { name: 'Back', exact: true }).first().click()
  await expect(page).toHaveURL(pageTwo)
  await expect(count).toHaveText('1–26 of 26 results')
  await expect(games.last()).toBeInViewport()
  await click('More filters')
  await click('2019')
  await click('Show 1 match')
  await expect(count).toHaveText('1–1 of 1 result')
  await expect(games).toHaveCount(1)
  await click('Show all results')
  await expect(count).toHaveText('1–24 of 122 results')
  await expect(page.locator('.import-result')).toHaveCount(0)
})

test('in-app links and archive controls stay in the document with working browser Back and Forward', async ({
  page,
}) => {
  const docs: string[] = []
  page.on('request', (r) => {
    if (r.resourceType() === 'document') docs.push(r.url())
  })
  await page.goto('/')
  await page.evaluate(() => {
    document.documentElement.dataset.riotVisit = 'first'
    addEventListener('hashchange', () => {
      document.documentElement.dataset.hashJump = 'yes'
    })
  })
  await page.getByRole('link', { name: 'Try the demo', exact: true }).first().click()
  await page.getByRole('button', { name: 'Matches', exact: true }).click()
  await page.getByRole('button', { name: 'Results', exact: true }).click()
  const count = page.locator('.archive-bar [role=status]')
  await expect(count).toHaveText('1–24 of 96 results')
  const everything = page.url()
  await page.getByRole('button', { name: 'I won', exact: true }).click()
  await expect(count).not.toContainText('96 results')
  const wins = page.url()
  const segment = await count.innerText()
  expect(wins).not.toEqual(everything)
  await expect(page.locator('html')).not.toHaveAttribute('data-hash-jump', 'yes')
  await page.goBack()
  await expect(page).toHaveURL(everything)
  await expect(count).toHaveText('1–24 of 96 results')
  await page.goForward()
  await expect(page).toHaveURL(wins)
  await expect(count).toHaveText(segment)
  await expect(page.locator('html')).toHaveAttribute('data-riot-visit', 'first')
  expect(docs).toHaveLength(1)
  await page.reload()
  await expect(count).toHaveText(segment)
})

test('Excel day-first history and a dotted booking range show the court time before saving', async ({
  page,
}) => {
  await page.goto('/#demo/history')
  await page.getByText('How to fill it in', { exact: true }).click()
  await expect(page.getByText('Leave Time zone blank for UK time.')).toBeVisible({ timeout: 4000 })
  const file =
    '\uFEFFDate;Time;Minutes;Venue;Court;Player A1;Player A2;Player B1;Player B2;Score;Timed;Playtomic\r\n04/05/2024;0,8125;90;"West; Club";3;Maya;Finn;Ruby;Jay;6-3 4-6 [10-8];no;'
  await page
    .locator('input[type=file][accept*="csv"]')
    .setInputFiles({ name: 'league.csv', mimeType: 'text/csv', buffer: Buffer.from(file) })
  await expect(page.locator('.preview-row')).toContainText('2024-05-04 · 19:30')
  await expect(page.getByRole('button', { name: 'Bring in one match' })).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.goto('/#demo/book')
  await expect(page.locator('.ticket-stub')).toBeVisible()
  await page.evaluate(() => {
    const event = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'clipboardData', {
      value: { getData: () => '£12/4 players\n📅 28/12/2031 7.30pm - 9pm' },
    })
    document.body.dispatchEvent(event)
  })
  await expect(page.locator('.ticket-stub')).toContainText(/28 Dec/i)
  await expect(page.locator('.ticket-stub')).toContainText('19:30')
  await expect(page.locator('.ticket-stub')).toContainText('21:00')
  await page.locator('.ticket-stub [data-ink=day]').click()
  await expect(page.getByRole('dialog')).toContainText('2031')
})
