import { test, expect } from '@playwright/test'
test('a rehearsal, including a fifth player, cannot post scores, votes or pencilled names', async ({
  page,
}) => {
  const sent: string[] = []
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (s: string) => {
          document.body.dataset.copied = String(s.includes('padel league') && !s.includes('Plume'))
        },
      },
    })
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/#create')
  await page.getByLabel('Squad name').fill('Four and a spare')
  await page.locator('.two-names input').first().fill('Bree')
  await page.locator('.door-dock button.primary').click()
  await expect(page.getByRole('heading', { name: 'Who do you play with?' })).toBeVisible()
  page.on('request', (r) => {
    if (r.url().includes('/api/')) sent.push(r.url() + ' ' + (r.postData() ?? ''))
  })
  await page.getByLabel('Name 1').fill('Plume')
  await page.getByLabel('Name 1').press('Enter')
  await expect(page.getByLabel('Name 2')).toBeFocused()
  await page.getByLabel('Name 2').fill('Nimble')
  await page.getByLabel('Name 3').fill('Jay')
  await click('There’s five of us')
  await page.getByLabel('Name 4').fill('Onyx')
  await page.reload()
  await expect(page.getByLabel('Name 4')).toHaveValue('Onyx')
  await click('Play a pretend night')
  for (const label of [
    'Pick who sits out',
    'Draw the teams',
    'Play the match',
    'You & Plume',
    'See the damage',
    'And for real?',
    'Go again',
    'Pick who sits out',
    'Draw the teams',
    'Play the match',
    'Nimble & Jay',
    'See the damage',
    'And for real?',
    'Get them in for real',
  ]) {
    await expect(page.getByText('Pretend', { exact: true })).toBeVisible()
    await expect(page.locator('h1')).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    await click(label)
  }
  await expect(page.getByRole('dialog')).toHaveCount(1)
  expect(sent.filter((l) => l.includes('"op"') && !l.includes('"op":"sync"')).length).toEqual(0)
  await click('Copy message and link')
  await expect(page.locator('body')).toHaveAttribute('data-copied', 'true')
  await click('Pick another way')
  await click('Just the link')
  await click('Sent it')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-theme', /day|night/)
  expect(sent.filter((l) => l.includes('"op":"issue"'))).toHaveLength(1)
  expect(sent.some((l) => /Plume|Nimble|Onyx/.test(l))).toBe(false)

  const guide = page.getByRole('button', { name: /^Play a pretend night We draw the teams/ })
  await expect(guide).toHaveCount(1)
  const score = page.getByRole('button', { name: /^Call the score/ })
  await expect(score).toContainText('Practice. Nothing is saved')
  await score.click()
  await expect(page.getByText('Pretend', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Bree & Plume won it', exact: true }).last().click()
  await click('6–4')
  await expect(page.getByRole('heading', { name: 'Second set. Still you two?' })).toBeVisible()
  await click('Close')
  expect(sent.some((l) => l.includes('"op":"action"') || /Plume|Nimble|Onyx/.test(l))).toBe(false)
})
