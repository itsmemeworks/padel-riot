import { test, expect } from '@playwright/test'

test('ten seasons stay navigable, from a filtered result back to the same page and year in stats', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/admin')
  await page.getByRole('button', { name: 'Add ten years of results' }).click()
  await page.getByRole('button', { name: 'Browse by year' }).click()
  const list = page.locator('.list-grid .result')
  const count = page.locator('.archive-bar [role=status]')
  await expect(count).toHaveText('1–24 of 1,040 results')
  await expect(list).toHaveCount(24)
  const jump = page.getByLabel('Jump to results')
  await jump.selectOption('44')
  await expect(count).toHaveText('1,033–1,040 of 1,040 results')
  await expect(list).toHaveCount(8)
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeDisabled()
  const year = page.getByLabel('Results year')
  const years = await year.locator('option').allTextContents()
  expect(years.length).toBeGreaterThanOrEqual(11)
  const chosen = years[4]
  await year.selectOption(chosen)
  const inYear = Number((await count.innerText()).split(' of ')[1].split(' ')[0])
  expect(inYear).toBeGreaterThan(90)
  await page.getByLabel('Results player').selectOption({ index: 1 })
  const player = await page.locator('[aria-label="Results player"] option:checked').innerText()
  await page.getByLabel('Result order').selectOption('oldest')
  await page.getByLabel('Results page').selectOption('2')
  await expect(count).toContainText('25–')
  const original = page.url()
  const item = list.nth(6)
  await expect(item).toContainText(chosen)
  await expect(item).toContainText(player)
  await item.scrollIntoViewIfNeeded()
  // The centre of a narrow result can be a name. Exercise both targets explicitly.
  await item.locator('.score-row b .person-link').first().click()
  await expect(page).toHaveURL(/#demo\/player\//)
  await expect(page.locator('.player-title')).toBeVisible()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page).toHaveURL(original)
  await expect(item).toBeInViewport()
  await item.locator('.match-target').click()
  await expect(page).toHaveURL(/#demo\/match\/decade-/)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page).toHaveURL(original)
  await expect(item).toBeInViewport()
  await expect(page.getByLabel('Results page')).toHaveValue('2')
  await page.reload()
  await expect(page.getByLabel('Results year')).toHaveValue(chosen)
  await expect(list.nth(0)).toContainText(player)
  await page.getByRole('button', { name: 'Stats', exact: true }).click()
  const period = page.getByLabel('Stats period')
  const games = page.locator('.metrics strong').first()
  await expect(games).toHaveText('1040')
  await period.selectOption(chosen)
  await expect(games).toHaveText(String(inYear))
  await expect(page.getByLabel('Rankings after match')).toHaveValue(String(inYear))
  await period.selectOption('all')
  await expect(page.getByLabel('Rankings after match')).toHaveValue('1040')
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
  const pageOne = page.url()
  await page.getByLabel('Jump to results').selectOption('3')
  await expect(count).toHaveText('49–72 of 96 results')
  const pageThree = page.url()
  expect(pageThree).not.toEqual(pageOne)
  await expect(page.locator('html')).not.toHaveAttribute('data-hash-jump', 'yes')
  await page.goBack()
  await expect(page).toHaveURL(pageOne)
  await expect(count).toHaveText('1–24 of 96 results')
  await page.goForward()
  await expect(page).toHaveURL(pageThree)
  await expect(count).toHaveText('49–72 of 96 results')
  await expect(page.locator('html')).toHaveAttribute('data-riot-visit', 'first')
  expect(docs).toHaveLength(1)
  await page.reload()
  await expect(count).toHaveText('49–72 of 96 results')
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
