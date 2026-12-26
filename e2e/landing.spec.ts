import { expect, test } from '@playwright/test'

// A squad's own server and the offline demo open on this shorter page. The
// public website has its own, in website.spec.ts.

test('the homepage lets a visitor make four before opening the full poll', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const nav = page.locator('.site-nav')
  if (page.viewportSize()!.width <= 740) await nav.getByRole('button', { name: 'Navigation' }).click()
  await nav.getByRole('link', { name: 'Find a time', exact: true }).click()
  const poll = page.locator('#find-time')
  await expect(poll).toBeInViewport()
  const cells = poll.locator('.weekend-grid button')
  await expect(cells).toHaveCount(9)
  const fri = cells.nth(2)
  await expect(fri).toHaveAccessibleName('Friday · Evening · 3 available')
  await expect(fri).toHaveAttribute('aria-pressed', 'false')
  await fri.focus()
  await page.keyboard.press('Space')
  await expect(fri).toHaveAttribute('aria-pressed', 'true')
  await expect(fri).toHaveAccessibleName('Friday · Evening · 4 available')
  const result = poll.getByRole('status')
  await expect(result).toContainText('Finn, Jay, Ruby, You')
  await expect(result.locator('.avatar')).toHaveCount(4)
  await expect(result.locator('.burst')).toHaveCount(0)
  await cells.nth(8).click()
  await expect(result).toContainText('1 available')
  await expect(result.locator('.avatar')).toHaveCount(1)
  await expect(fri).toHaveAttribute('aria-pressed', 'true')
  await cells.nth(8).click()
  await expect(result).toContainText('0 available')
  await poll.getByRole('button', { name: 'Reset poll' }).click()
  await expect(result.locator('.avatar')).toHaveCount(3)
  await expect(fri).toHaveAttribute('aria-pressed', 'false')
  await poll.locator('a[href="#demo/find"]').click()
  await expect(page.getByRole('heading', { name: 'Which nights?', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ask everyone' })).toBeVisible()
})

test('the homepage uses the real scorecard and keeps the privacy choice on the way into the demo', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#match-day')
  const day = page.locator('#match-day')
  const card = day.locator('.paper-card img')
  await expect(card).toBeVisible()
  await expect(card).toHaveAttribute('alt', /Maya & Ruby vs Zoe & Liv/)
  await expect.poll(() => card.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080)
  await day.getByRole('button', { name: 'Night', exact: true }).click()
  await expect(card).toBeVisible()
  await day.getByRole('switch', { name: 'Names and avatars' }).click()
  await expect(card).toHaveAttribute('alt', /A1 & A2 vs B1 & B2/)
  await day.getByRole('link', { name: 'Share card' }).click()
  await expect(page.locator('.card-art img')).toHaveAttribute('alt', /Us.+Them/)
  const edit = await page.locator('.proof-adjust').isVisible()
  if (edit) await page.locator('.proof-adjust').click()
  await expect(page.getByRole('button', { name: 'Night', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('switch', { name: 'Names and faces' })).not.toBeChecked()
  await page.getByRole('switch', { name: 'Names and faces' }).click()
  if (edit) await page.locator('.proof-options footer button').click()
  await expect(page.locator('.card-art img')).toHaveAttribute('alt', /Maya and Ruby vs Zoe and Liv/)
})

test('match-day links open working local examples, including early chat and a fresh rematch', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const routes = [
    ['book', '.book-ticket .booking-edit'],
    ['chat/next', '.compose'],
    ['match/review', '.score-tile'],
    ['matches/results', '.archive-field'],
    ['rematch/demo-95', '.booking-page'],
  ] as const
  for (const [link, target] of routes) {
    await page.goto('/#match-day')
    await page.locator('#match-day .proof-steps summary').click()
    await page.locator('#match-day a[href="#demo/' + link + '"]').click()
    await expect(page.locator(target).first()).toBeVisible()
    await expect(page).toHaveURL('/' + '#demo/' + link)
  }
})

test('the replay links the selected player to the tie-breaks behind their win rate', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#replay')
  const replay = page.locator('#replay')
  await replay.getByRole('button', { name: 'Follow Finn', exact: true }).click()
  const spotlight = replay.locator('.replay-profile')
  const link = spotlight.getByRole('link')
  await expect(link).toHaveAttribute('href', '#demo/player/p1')
  const wins = await spotlight.locator('b').innerText()
  const rate = await spotlight.locator('strong').innerText()
  expect(wins).toMatch(/^\d+ \/ \d+$/)
  expect(rate).toMatch(/^\d+%$/)
  await link.click()
  await expect(page.locator('.player-page')).toBeVisible()
  const scores = page.locator('.player-sections').getByRole('button', { name: 'Scores', exact: true })
  if (await scores.isVisible()) await scores.click()
  const tie = page.getByRole('button', { name: /Tie-breaks won/ })
  const [won, played] = wins.split(' / ').map(Number)
  expect(rate).toBe(Math.round((won * 100) / played) + '%')
  await expect(tie).toContainText(wins.replace(' / ', ' of '))
  await tie.click()
  await expect(page.locator('.player-split .q-result').first()).toBeVisible()
})

test('visitors can try both outcomes and go straight to all the real badges', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('.site-foot a[href="#targets"]').click()
  const card = page.locator('.badge-challenge')
  await expect(card.locator('.challenge-count')).toContainText('14 / 15')
  await card.getByRole('button', { name: 'Liv', exact: true }).click()
  await expect(card.getByRole('status')).toContainText('Liv wins')
  await expect(card.locator('.challenge-count')).toContainText('14 / 15')
  await card.getByRole('button', { name: 'Maya', exact: true }).click()
  await expect(card.getByRole('status')).toContainText('Badge unlocked')
  await expect(card.locator('.challenge-count')).toContainText('15 / 15')
  await card.getByRole('link', { name: 'Explore all 70 badges' }).click()
  await expect(page.locator('.wall-medal')).toHaveCount(70)
  // A website prediction must never mutate the example's source matches.
  const next = page
    .locator('.wall-medal')
    .filter({ hasText: 'Rent free' })
    .filter({ hasNotText: 'Still' })
  await expect(next).toContainText(/14\s*\/\s*15/)
})
