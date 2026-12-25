import { test, expect } from '@playwright/test'
import { button, sandboxClipboard, clipboard } from './entry'
test('the organiser can invite before optional style and house rules, without changing the link', async ({
  page,
}) => {
  const hosted = test.info().config.metadata.edition === 'cloud'
  await sandboxClipboard(page)
  await page.goto('/#create')
  await page.getByLabel('Squad name').fill('Weekend Rally')
  await page.locator('.two-names input').first().fill('Rae')
  await expect(button(page, 'Start the squad')).toBeVisible()
  await expect(page.getByLabel('Where do you usually play?')).toHaveCount(0)
  await expect(page.getByRole('switch', { name: /Share usage counts/ })).toHaveCount(0)
  await button(page, 'Start the squad').click()
  await expect(page).toHaveURL(/\/first\/mates$/)
  await button(page, 'Skip it').click()
  const home = '/#s/' + new URL(page.url()).hash.split('/')[1]
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await page.goto(home + '/invite')
  await button(page, 'Make an invite').click()
  await button(page, 'Copy link').click()
  const first = await clipboard(page)
  expect(/#join\/[\w-]{36}\/[\w-]{43}/.test(first)).toBeTruthy()
  await button(page, 'Send the invite').click()
  await expect(page.getByRole('dialog')).toContainText('can see the squad’s photos')
  await button(page, 'Copy the message').click()
  const message = await clipboard(page)
  expect(message.startsWith('Join Weekend Rally on Padel Riot.') && message.endsWith(first)).toBeTruthy()
  await page.goto(home + '/kickoff')
  await page.getByRole('button', { name: /Make your coin/ }).click()
  await page.locator('input[type=file]').first().setInputFiles('public/ball.webp')
  await expect(page.locator('.player-title img').first()).toBeVisible()
  await expect(
    page.getByText('Anyone with a valid squad invite can see player photos.').first(),
  ).toBeVisible()
  const saved = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.request().postDataJSON()?.action?.type === 'profile',
  )
  await button(page, 'Save profile').click()
  expect((await saved).ok()).toBeTruthy()
  await page.goto(home + '/kickoff')
  await page.getByRole('button', { name: /Where do you play/ }).click()
  await expect(page.getByText('Squad colours and badge')).toBeVisible()
  if (hosted) await expect(page.getByLabel('Player limit')).toHaveCount(0)
  else await expect(page.getByLabel('Player limit')).toHaveValue('8')
  await expect(page.getByRole('switch', { name: /Match chat/ })).toBeChecked()
  await expect(page.getByRole('switch', { name: /Photos on coins/ })).toBeChecked()
  await expect(page.getByRole('switch', { name: /past results/ })).not.toBeChecked()
  await page.getByLabel('Where do you usually play?').fill('Court North')
  if (!hosted) await page.getByLabel('Player limit').selectOption('6')
  await button(page, 'Save the house rules').click()
  await expect(page).toHaveURL(home)
  await page.goto(home + '/invite')
  await button(page, 'Copy link').click()
  expect((await clipboard(page)) === first).toBeTruthy()
  await page.goto(home + '/book')
  await expect(page.getByLabel('Venue', { exact: true })).toHaveValue('Court North')
})
