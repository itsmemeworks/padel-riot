import { expect, test } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'

test('the named reset question cancels safely and Undo restores the previous demo', async ({ page }) => {
  await page.goto('/#demo/settings')
  const size = page.getByLabel('Demo squad size')
  await size.selectOption('5')
  const start = page.getByRole('button', { name: 'Start fresh demo', exact: true })
  const earned = 'riot:earned:sample:p0'
  const previous = await page.evaluate((k) => localStorage.getItem(k), earned)
  expect(previous).toBeTruthy()
  await start.focus()
  await start.click()
  const question = page.getByRole('alertdialog', { name: 'Start fresh demo' })
  await expect(question).toBeVisible({ timeout: 2000 })
  await expect(question).toContainText('5 players')
  const cancel = question.getByRole('button', { name: 'Cancel', exact: true })
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(question).toHaveCount(0)
  await expect(start).toBeFocused()
  await expect(size).toHaveValue('5')
  await start.click()
  await cancel.click()
  await expect(question).toHaveCount(0)
  await start.click()
  await question.getByRole('button', { name: 'Start fresh demo' }).click()
  await expect(page.locator('.club-intro')).toHaveText('5 / 16 players')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.locator('.club-intro')).toHaveText('8 / 16 players')
  expect(await page.evaluate((k) => localStorage.getItem(k), earned)).toEqual(previous)
  await page.reload()
  await expect(page.locator('.club-intro')).toHaveText('8 / 16 players')
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0)
})

test('leaving a question via navigation abandons it without a later action', async ({ page }) => {
  await page.goto('/#demo/settings')
  await page.getByLabel('Demo squad size').selectOption('4')
  await page.getByRole('button', { name: 'Start fresh demo', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 2000 })
  await page.evaluate(() => {
    location.hash = 'demo/matches'
  })
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Home', exact: true }).first().click()
  await expect(page.locator('.club-intro')).toHaveText('8 / 16 players')
})

it('an organiser can withdraw a handover, and cancelling a removal leaves the team intact', async ({
  page,
}) => {
  const h = make()
  try {
    const { admin, group } = await h.squad(4)
    await page.route('**/api/riot**', async (route) => {
      const request = route.request(),
        u = new URL(request.url())
      if (u.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      await route.fulfill({
        json: await admin.hit(
          request.method() === 'POST' ? request.postDataJSON() : undefined,
          u.search,
        ),
      })
    })
    await page.goto('/#s/' + group + '/admin')
    const offer = page.getByRole('button', { name: 'Offer organiser role', exact: true })
    await offer.click()
    const q = page.getByRole('alertdialog')
    await expect(q).toContainText('A1')
    await q.getByRole('button', { name: 'Offer organiser role' }).click()
    await expect(page.getByRole('button', { name: 'Cancel handover' })).toBeVisible()
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect(offer).toBeVisible()
    expect((await admin.get()).board!.handover).toBeUndefined()
    await page.getByRole('button', { name: 'Remove A1', exact: true }).click()
    await q.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(q).toHaveCount(0)
    expect((await admin.get()).board!.group.players.filter((p) => !p.retired)).toHaveLength(4)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
