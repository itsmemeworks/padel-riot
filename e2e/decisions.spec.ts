import { demoSize, countDemo } from './demo-size'
import { expect, test } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'

test('the named reset question cancels safely and Undo restores the previous demo', async ({ page }) => {
  const size = await demoSize(page, 5)
  const start = page.getByRole('button', { name: 'Start again with 5', exact: true })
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
  await expect(size).toHaveText('5')
  await start.click()
  await cancel.click()
  await expect(question).toHaveCount(0)
  await start.click()
  await question.getByRole('button', { name: 'Start fresh demo' }).click()
  await countDemo(page, 5)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await countDemo(page, 8)
  expect(await page.evaluate((k) => localStorage.getItem(k), earned)).toEqual(previous)
  await page.reload()
  await countDemo(page, 8)
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0)
})

test('the reset offer leaves the next pinned action in reach, including on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await demoSize(page, 5)
  await page.getByRole('button', { name: 'Start again with 5' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Start fresh demo' }).click()
  await countDemo(page, 5)
  const undo = page.locator('.undo-notice')
  await expect(undo).toBeVisible()
  await page.getByRole('button', { name: 'Cup', exact: true }).click()
  await page.getByRole('button', { name: 'Start a Cup' }).click()
  const action = page.getByRole('button', { name: 'Start a Mini Cup' })
  await expect(action).toBeVisible()
  await action.scrollIntoViewIfNeeded()
  await undo.getByRole('button', { name: 'Undo' }).focus()
  await expect
    .poll(
      async () => {
        const bottom = await undo.boundingBox()
        const pinned = await action.boundingBox()
        return bottom && pinned && bottom.y >= 0 && pinned.y + 0.5 >= bottom.y + bottom.height
      },
      { timeout: 1600 },
    )
    .toBeTruthy()
  await action.click()
  await expect(page.getByRole('button', { name: 'Start it and tell everyone' })).toBeEnabled()
})

test('leaving a question via navigation abandons it without a later action', async ({ page }) => {
  await demoSize(page, 4)
  await page.getByRole('button', { name: 'Start again with 4', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 2000 })
  await page.evaluate(() => {
    location.hash = 'demo/matches'
  })
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Home', exact: true }).first().click()
  await countDemo(page, 8)
})

it('an organiser can withdraw a handover, and cancelling a removal leaves the team intact', async ({
  page,
}) => {
  const h = make()
  try {
    const { admin, group, members } = await h.squad(4, true)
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
    const a = (await members[1].get()).board!.me
    const open = (tool: string) => page.goto('/#s/' + group + '/admin/' + tool + '/' + a)
    await open('handover')
    const offer = page.getByRole('button', { name: 'Offer it to A1', exact: true })
    await offer.click()
    await expect(page.getByRole('heading', { name: 'Make A1 the organiser' })).toBeVisible()
    await page.getByRole('button', { name: 'Send the offer' }).click()
    await expect(page.getByRole('button', { name: 'Take back the offer' })).toBeVisible()
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect(offer).toBeVisible()
    expect((await admin.get()).board!.handover).toBeUndefined()
    await open('remove')
    await page.getByRole('button', { name: 'Remove A1', exact: true }).click()
    const q = page.getByRole('alertdialog')
    await expect(q).toContainText('A1')
    await q.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(q).toHaveCount(0)
    expect((await admin.get()).board!.group.players.filter((p) => !p.retired)).toHaveLength(4)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

test('a double-sized reply keeps its word together and the two actions in reach', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?lang=de#demo/match/next')
  const out = page.locator('.rsvp button').last()
  await expect(out).toBeVisible()
  await page.evaluate(() => document.documentElement.style.setProperty('font-size', '200%', 'important'))
  await out.click()
  const undo = page.locator('.undo-notice')
  await expect(undo.locator('b')).toHaveText('Abgesagt')
  const count = await undo.locator('b').evaluate((el) => {
    const r = document.createRange()
    r.selectNodeContents(el)
    return r.getClientRects().length
  })
  expect(count).toBe(1)
  await undo.locator('button').first().click()
  await expect(page.locator('.rsvp button').first()).toHaveAttribute('aria-pressed', 'true')
})
