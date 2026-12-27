import { demoSize, countDemo } from './demo-size'
import { expect, test, type Page } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { picture } from './readability'
import { players, fits } from './match-players'
import { parseScore } from '../shared/csv'
import { shift } from '../shared/model'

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

for (const fresh of [true, false])
  test(
    'a one-time question on Home shows live answers and a booking for four, ' +
      (fresh ? 'first night' : 'established squad'),
    async ({ browser, page }) => {
      const s = await players(browser, page, 5)
      try {
        if (!fresh)
          await s.act(0, {
            type: 'history',
            rows: [
              {
                booking: { ...s.booking, day: shift(s.booking.day, -12) },
                slots: s.roster.slice(0, 4),
                score: parseScore('6-3 6-4'),
              },
            ],
          })
        const asker = fresh ? 0 : 1
        const booking = { ...s.booking, court: '', link: '' }
        await s.act(asker, { type: 'ask', booking })
        const question = (await s.get()).group.polls![0]
        const vote = (i: number, yes = true) => s.act(i, { type: 'vote', poll: question.id, yes })
        await vote(0)
        await vote(1)
        await vote(2)
        await vote(4, false)
        const home = await s.via(asker, '')
        const lead = home.locator('.first-story, .night-hook').first()
        const primary = home.locator('.first-actions .primary,.home-game .primary').first()
        await expect(lead).toBeVisible()
        await picture(home, 'three')
        await expect.soft(lead).toContainText('3 available', { timeout: 1400 })
        await expect.soft(primary).toHaveText('See everyone’s answers', { timeout: 1200 })
        await vote(3)
        await home.reload()
        await expect(lead).toBeVisible()
        await picture(home, 'four')
        await expect.soft(lead).toContainText('4 available', { timeout: 1600 })
        await expect(primary).toHaveText('Book the court', { timeout: 1400 })
        await fits(home)
        await primary.click()
        await expect(home).toHaveURL(new RegExp('/poll/' + question.id + '$'))
        await expect(home.locator('.booking-edit h1')).toContainText('got four. Which court?')
        await picture(home, 'book')
        expect((await s.get()).group.games).toHaveLength(fresh ? 0 : 1)
        const member = await s.via(3, '')
        await expect(member.locator('.first-actions .primary,.home-game .primary').first()).toHaveText(
          'See everyone’s answers',
        )
        await member.locator('.first-actions .primary,.home-game .primary').first().click()
        await expect(member).toHaveURL(new RegExp('/ask/detail/' + question.id + '$'))
        await expect(member.getByRole('button', { name: 'We’ve booked it' })).toHaveCount(0)
      } finally {
        await s.cleanup()
      }
    },
  )

async function cancelRisk(page: Page, heading: string, label: string, capture: string) {
  const box = page.getByRole('alertdialog')
  await expect(box).toBeVisible()
  if (page.viewportSize()!.width >= 600) await box.locator('.btn.ghost').hover()
  await picture(page, capture)
  const actual = await box.evaluate((el) => {
    const action = el.querySelector<HTMLElement>('.btn.primary')!
    const cancel = el.querySelector<HTMLElement>('.btn.ghost')!
    const sample = document.createElement('span')
    sample.style.background = 'var(--pr-c-red)'
    el.appendChild(sample)
    const red = getComputedStyle(sample).backgroundColor
    sample.remove()
    const a = action.getBoundingClientRect(),
      b = cancel.getBoundingClientRect()
    return {
      heading: el.querySelector('h2')?.textContent,
      detail: !!el.querySelector('#decision-copy p')?.textContent,
      action: action.textContent?.trim(),
      danger: red === getComputedStyle(action).backgroundColor,
      aligned: innerWidth < 600 || (Math.abs(a.top - b.top) < 1 && Math.abs(a.height - b.height) < 1),
      first: document.activeElement === cancel,
    }
  })
  expect
    .soft(actual)
    .toEqual({ heading, detail: true, action: label, danger: true, aligned: true, first: true })
  await page.keyboard.press('Escape')
  await expect(box).toHaveCount(0)
}

test('Member, profile and safety decisions lead with a question and a red action', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 2)
  try {
    await s.via(0, 'admin/remove/' + s.roster[1])
    await page.getByRole('button', { name: 'Remove Mate 1', exact: true }).click()
    await cancelRisk(page, 'Remove Mate 1?', 'Remove Mate 1', 'remove-member')
    await s.via(0, 'squad/safety/' + s.roster[1])
    await page.getByRole('button', { name: /Block Finn/ }).click()
    await cancelRisk(page, 'Block Finn?', 'Block Finn', 'block-person')
    await page.getByRole('button', { name: /Pause posting/ }).click()
    await cancelRisk(page, 'Pause Finn’s posting?', 'Pause posting', 'pause-posting')
    const friend = await s.via(1, 'account/delete')
    await friend.getByLabel('Type your name to confirm: Mate 1').fill('Mate 1')
    await friend.getByRole('button', { name: 'Delete my profile' }).click()
    await cancelRisk(friend, 'Delete my profile?', 'Delete my profile', 'delete-profile')
    await fits(friend)
    expect((await s.get()).group.players).toHaveLength(2)
  } finally {
    await s.cleanup()
  }
})

test('Deleting a sole-player squad counts one profile and keeps cancellation in focus', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 1)
  try {
    await s.via(0, 'admin/delete')
    await page.locator('.account-deletion input').fill('Nine Lobs')
    await page.getByRole('button', { name: 'Delete the squad', exact: true }).click()
    const q = page.getByRole('alertdialog')
    await expect.soft(q).toContainText('0 matches and 1 profile go now')
    await cancelRisk(page, 'Delete the squad?', 'Delete the squad', 'sole-organiser')
    expect((await s.get()).group.players).toHaveLength(1)
  } finally {
    await s.cleanup()
  }
})

test('The recipient gets a personal deadline and the former organiser sees the accepted handover', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 2)
  try {
    await s.via(0, 'admin/handover/' + s.roster[1])
    await page.getByRole('button', { name: 'Offer it to Mate 1' }).click()
    await page.getByRole('button', { name: 'Send the offer' }).click()
    await expect(page.getByRole('button', { name: 'Take back the offer' })).toBeVisible()
    await picture(page, 'offered')
    const friend = await s.via(1, 'admin/handover')
    const take = friend.getByRole('button', { name: 'Take over the squad' })
    await expect(take).toBeVisible()
    await picture(friend, 'recipient')
    await expect.soft(friend.locator('.safety-centre')).toContainText('You have until', { timeout: 900 })
    await take.click()
    await expect.poll(async () => (await s.get()).group.owner).toBe(s.roster[1])
    await page.evaluate(() => window.dispatchEvent(new Event('riot:refresh')))
    await expect(page.getByRole('button', { name: 'Back to Home' })).toBeVisible()
    await picture(page, 'accepted')
    await expect(page.getByRole('heading', { name: 'Finn runs it now.' })).toBeVisible()
    await expect(page.locator('body')).not.toContainText('That offer’s gone.')
  } finally {
    await s.cleanup()
  }
})
