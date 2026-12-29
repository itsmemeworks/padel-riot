import { test, expect } from '@playwright/test'
import { picture } from './readability'
import { button, createHere } from './entry'

// The app shell can install its worker on reload. These fixtures model two
// different hosts and require all status requests to reach the test server.
test.use({ serviceWorkers: 'block' })

test('six manual beats, appearance reset and a clean route to the invite', async ({ page }) => {
  await page.route('**/api/riot', (r) => r.fulfill({ json: { lobby: { operator: true, groups: [] } } }))
  await page.goto('/#start')
  const court = page.getByRole('button', { name: 'Next', exact: true })
  await expect(court).toBeVisible({ timeout: 4300 })
  await expect(court.locator('.court-spot')).toHaveCount(4)
  const group = page.getByRole('group', { name: 'What it does' })
  const first = group.getByRole('button').first()
  await court.click()
  await expect(group.locator('[aria-pressed=true]')).toHaveAccessibleName('The night')
  await first.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(group.locator('[aria-pressed=true]')).toHaveAccessibleName('The Cup')
  await page.keyboard.press('ArrowRight')
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await page.locator('[data-preferences]').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Night', { exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await dialog.getByText('Automatic', { exact: true }).click()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'day')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await dialog.getByText('Language', { exact: true }).click()
  await expect(dialog.locator('[lang]')).toHaveCount(10)
  const columns = await dialog.locator('.language-list').evaluate((group) => {
    const first = group.firstElementChild!.getBoundingClientRect()
    return Array.from(group.children).filter(
      (c) => Math.abs(c.getBoundingClientRect().top - first.top) < 1,
    ).length
  })
  expect(columns).toBe((page.viewportSize()?.width ?? 0) >= 700 ? 3 : 2)
  await expect(
    dialog.getByText('Names and anything your mates have typed stay as they are.'),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await page.getByRole('link', { name: 'I’ve been invited' }).click()
  await expect(page.getByRole('heading', { name: 'Got a link?' })).toBeVisible()
  await page.getByRole('textbox').fill('Are you playing on Friday?')
  await expect(page.getByRole('alert')).toContainText('There’s no Padel Riot link')
  await page.goBack()
  await page.getByRole('link', { name: 'Start a squad' }).click()
  await expect(page).toHaveURL(/#create$/)
})

test('self-hosted welcome follows setup status without naming a private squad', async ({ page }) => {
  let installation = 'ready'
  await page.route('**/api/riot', (r) =>
    r.fulfill({ json: { lobby: { operator: false, installation, groups: [] } } }),
  )
  await page.goto('/#start')
  await expect(page.getByRole('link', { name: 'Set up the first squad' })).toBeVisible({ timeout: 4300 })
  installation = 'claimed'
  await page.goto('about:blank')
  await page.goto('/#start')
  await expect(page.getByRole('heading', { name: 'This court’s taken.' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'I’ve got a link' })).toHaveAttribute('href', '#enter')
  await expect(page.getByText('Set up the first squad')).toHaveCount(0)
})

test('slow starts offer a saved schedule, then a retry with the address intact', async ({ page }) => {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/riot', async (route) => {
    await gate
    await route.fulfill({ json: { lobby: { operator: true, groups: [] } } }).catch(() => {})
  })
  await page.goto('/#start')
  try {
    await expect(page.getByRole('button', { name: 'Show what’s saved' })).toBeVisible({ timeout: 7200 })
    await expect(page.getByRole('heading', { name: 'The server isn’t answering.' })).toBeVisible({
      timeout: 10000,
    })
    await page.getByRole('button', { name: 'Try again' }).click()
  } finally {
    release()
  }
  await expect(page.getByRole('link', { name: 'Start a squad' })).toBeVisible()
  await expect(page).toHaveURL(/#start$/)
})

test('appearance choices make room for a Finnish label at double size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/api/riot', (r) => r.fulfill({ json: { lobby: { operator: true, groups: [] } } }))
  await page.goto('/?lang=fi#start')
  await page.locator('[data-preferences]').click()
  const word = page.getByRole('button', { name: 'Automaattinen', exact: true })
  await expect(word).toBeVisible()
  await page.evaluate(() => document.documentElement.style.setProperty('font-size', '200%', 'important'))
  const lines = await word.evaluate((button) => {
    const range = document.createRange()
    range.selectNodeContents(button)
    return range.getClientRects().length
  })
  expect(lines).toBe(1)
})

test('Open app on the front page welcomes a new browser through all six beats', async ({ page }) => {
  await page.goto('/')
  const app = page.getByRole('link', { name: 'Open app', exact: true }).first()
  await app.scrollIntoViewIfNeeded()
  await picture(page, 'front-link')
  await app.click()
  await expect(page).toHaveURL(/#app$/)
  await expect(page.getByRole('heading', { name: 'Good mates. Bad losers.' })).toBeVisible({
    timeout: 4300,
  })
  const beats = page.getByRole('group', { name: 'What it does' }).getByRole('button')
  await expect(beats).toHaveCount(6)
  for (let i = 0; i < 6; i++) {
    await expect(beats.nth(i)).toHaveAttribute('aria-pressed', 'true')
    await picture(page, 'beat-' + (i + 1))
    if (i < 5) await page.getByRole('button', { name: 'Next', exact: true }).click()
  }
  await page.getByRole('link', { name: 'Start a squad' }).click()
  await expect(page.getByLabel('Squad name')).toBeVisible()
})

test('One pending request is still an entry on Open app', async ({ page }) => {
  const group = { id: '55555555-1212-4789-8666-444444444444', name: 'The Lob Club', pending: true }
  await page.route('**/api/riot**', (r) =>
    r.fulfill({ json: { lobby: { operator: true, groups: [group] } } }),
  )
  await page.goto('/#app')
  const link = page.getByRole('link', { name: /The Lob Club/ })
  await expect(link).toContainText('Waiting')
  await expect(link).toHaveAttribute('href', '#s/' + group.id)
})

test('Starting a squad focuses the private names step and keeps a real Finn unique in practice', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const home = await createHere(page, 'Top Spin', 'Finn')
  const heading = page.getByRole('heading', { name: 'Who do you play with?' })
  await expect(heading).toBeVisible()
  await picture(page, 'mate-focus')
  expect.soft(await heading.evaluate((el) => document.activeElement === el)).toBe(true)
  expect.soft(await page.locator('.door-story').innerText()).toContain('on this device')
  await page.getByLabel('Name 1').fill('Kai')
  await expect(page.getByLabel('Name 1')).toBeFocused()
  await page.goto(home)
  await expect(page.locator('.pencilled .night-row').first()).toBeVisible()
  await picture(page, 'no-second-finn')
  expect.soft(await page.locator('.pencilled .night-row .grow').allTextContents()).not.toContain('Finn')
  await page.goto(home + '/first/taste')
  for (const choice of ['Draw the teams', 'Play the match', 'You & Kai', 'See the damage'])
    await button(page, choice).click()
  const table = page.locator('.door-court .night-row .grow')
  await expect(table).toHaveCount(4)
  await picture(page, 'invented-table')
  const names = await table.allTextContents()
  expect(names).toContain('You')
  expect(names).toContain('Kai')
  expect(names).not.toContain('Finn')
  expect(new Set(names).size).toBe(4)
})
