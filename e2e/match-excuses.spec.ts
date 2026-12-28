import { expect, test } from '@playwright/test'
import { fits, players } from './match-players'
import { shift } from '../shared/model'
import { picture } from './readability'

test('the losing pair can choose an excuse, see it on the result and in private Wrapped, then remove it', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.act(0, {
      type: 'history',
      rows: [
        {
          booking: { ...s.booking, day: shift(s.booking.day, -7) },
          slots: s.roster,
          score: {
            sets: [
              [3, 6],
              [4, 6],
            ],
            timed: false,
            tiebreak: false,
          },
        },
      ],
    })
    const id = (await s.get()).group.games[0].id
    await s.via(0, 'match/' + id)
    const line = 'The glass moved.'
    const scores = page.locator('.score-tile')
    await expect(scores).toBeVisible()
    const geometry = await scores.evaluate((el) => {
      const card = el.getBoundingClientRect()
      const children = Array.from(el.children, (n) => n.getBoundingClientRect())
      return {
        filled: children.every((child) => child.width >= card.width * 0.7),
        ordered: children.every((child, i) => !i || child.top >= children[i - 1].bottom - 1),
      }
    })
    expect(geometry).toEqual({ filled: true, ordered: true })
    const card = page.locator('.match-excuse')
    await card.getByRole('button', { name: 'What’s the excuse?' }).click()
    const sheet = page.getByRole('dialog', { name: 'What’s the excuse?' })
    const field = sheet.getByRole('textbox', { name: 'Your excuse' })
    await expect(field).toBeVisible({ timeout: 5000 })
    await picture(page, 'excuse-from-match')
    await page.keyboard.press('Escape')
    await page.goto(s.paths + 'chat/' + id)
    await page.locator('.chat-starters .open-excuse').click()
    await expect(sheet.locator('.excuse-sign')).toBeVisible()
    await picture(page, 'excuse-from-chat')
    await page.keyboard.press('Escape')
    await page.goto(s.paths + 'match/' + id)
    await card.locator('.open-excuse').click()
    await field.fill('One two three four five six seven')
    await expect(sheet).toContainText('7 words. Six is the limit.')
    const send = sheet.getByRole('button', { name: 'Go with that' })
    await expect(send).toBeDisabled()
    await sheet.getByRole('button', { name: line }).click()
    await expect(sheet).toContainText('3 of 6 words')
    await expect(field).toHaveValue(line)
    await send.click()
    await expect(sheet).not.toBeVisible()
    await expect(card.getByText(line)).toBeVisible()
    await fits(page)
    const other = await s.via(2, 'match/' + id)
    await expect(other.locator('.match-excuse')).toContainText(line)
    await expect(other.locator('.match-excuse .open-excuse')).toHaveCount(0)
    await page.goto(s.paths + 'chat/' + id)
    await expect(page.locator('.post').filter({ hasText: line })).toContainText('Excuse of the night')
    const initial = page.viewportSize()!
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      // The thread moves into its own column on wide screens. Wait for
      // that layout and the original message before measuring the badge.
      const room = page.locator(
        width >= 768 ? '.match-hub.with-room aside.chat-room' : '.match-hub.reading .match-body',
      )
      const badge = room.locator('.post').filter({ hasText: line }).locator('.excuse-label')
      await expect(badge).toHaveCount(1)
      await expect(badge).toHaveText('Excuse of the night')
      await badge.scrollIntoViewIfNeeded()
      await expect(badge).toBeVisible()
      await picture(page, 'excuse-in-bubble-' + width)
      // A rounded intersection ratio can include fractions of the padding.
      // Check every edge of the actual text against the visible, unclipped
      // part of the badge and keep the bubble's original six-pixel inset.
      const bounds = await badge.evaluate(async (el) => {
        const visible = await new Promise<DOMRectReadOnly>((resolve) => {
          const observer = new IntersectionObserver(([entry]) => {
            observer.disconnect()
            resolve(entry.intersectionRect)
          })
          observer.observe(el)
        })
        const bubble = el.parentElement!.getBoundingClientRect()
        const range = document.createRange()
        range.selectNodeContents(el)
        const label = range.getBoundingClientRect()
        return {
          width: label.width,
          height: label.height,
          inset: Math.min(label.left - bubble.left, bubble.right - label.right, label.top - bubble.top),
          clearance: Math.min(
            label.left - visible.left,
            visible.right - label.right,
            label.top - visible.top,
            visible.bottom - label.bottom,
          ),
        }
      })
      expect(bounds.width).toBeGreaterThan(0)
      expect(bounds.height).toBeGreaterThan(0)
      expect(bounds.clearance).toBeGreaterThanOrEqual(0)
      expect.soft(bounds.inset).toBeGreaterThanOrEqual(6)
    }
    await page.setViewportSize(initial)
    await page.goto(s.paths + 'wrapped')
    const podium = page.locator('.wrap-excuses')
    await expect(podium).toContainText(line)
    await podium.getByRole('button', { name: 'Share' }).click()
    const exportSheet = page.locator('dialog.q-picture')
    await expect(exportSheet.locator('.q-print img')).toHaveAttribute('alt', /reactions/)
    await expect(exportSheet.locator('.q-print img')).not.toHaveAttribute('alt', /The glass moved/)
    await expect(exportSheet).not.toContainText(line)
    await page.keyboard.press('Escape')
    await expect(exportSheet).toHaveCount(0)
    await fits(page)
    await podium.getByRole('button', { name: /View match/ }).click()
    await card.getByRole('button', { name: 'Remove message' }).click()
    await page
      .getByRole('alertdialog', { name: 'Remove it' })
      .getByRole('button', { name: 'Remove it', exact: true })
      .click()
    await expect(card.locator('.open-excuse')).toBeVisible()
    await card.locator('.open-excuse').click()
    await expect(field).toBeVisible()
    await page.goto(s.paths + 'wrapped')
    await expect(page.locator('.wrapped-stage')).toBeVisible()
    await expect(podium).toHaveCount(0)
  } finally {
    await s.cleanup()
  }
})
