import { expect, test, type Page } from '@playwright/test'
import { players, fits } from './match-players'
import { shift } from '../shared/model'
import { buttonTab, contrast, picture } from './readability'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function tab(p: Page, text: string) {
  const item = p.locator('.find-mobile-tabs').getByRole('button', { name: text })
  if (await item.isVisible()) await item.click()
}

test('five people find a time, a withdrawal blocks the handoff and a confirmed booking requests fresh replies', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async ({ text }: { text: string }) => {
          ;(window as any).shared = text
        },
      })
    })
    await s.via(0, 'matches')
    await button(page, 'Start with a night').click()
    await page.locator('.date-precision summary').click()
    await page.locator('.date-precision input[type=date]').first().fill(s.booking.day)
    await page.locator('.date-precision input[type=date]').last().fill(shift(s.booking.day, 2))
    await button(page, 'Any time').click()
    await page.locator('.paint-day button:first-child').first().click()
    await expect(page.locator('.find-cell[aria-pressed=true]')).toHaveCount(6)
    await fits(page)
    await button(page, 'Ask everyone').click()
    await expect(page.locator('.find-host')).toContainText('1 of 5 replied')
    const p = (await s.get()).group.windows![0]
    const day = shift(s.booking.day, 1),
      key = day + '-eve'
    expect(p.votes[s.roster[0]]).not.toContain(s.booking.day + '-am')
    await button(page, 'Share').click()
    const message = await page.evaluate(() => (window as any).shared as string)
    expect(message).toContain('Nine Lobs')
    expect(message).toContain('#s/' + s.group + '/find/' + p.id)
    expect(message).not.toMatch(/#(join|device|recover)|[?&]token|Mate 1|Finn/)
    const other = await s.via(1, 'inbox')
    await other.locator('.notice').filter({ hasText: 'When are you free?' }).first().click()
    await expect(other).toHaveURL(s.paths + 'find/' + p.id)
    await other.locator('[data-slot="' + key + '"]').click()
    await button(other, 'Send my times').click()
    await expect(page.locator('.find-host')).toContainText('2 of 5 replied')
    await Promise.all(
      [2, 3, 4].map((i) =>
        s.act(i, { type: 'windowVote', poll: p.id, previous: null, choices: i === 4 ? [] : [key] }),
      ),
    )
    await expect(page.locator('.find-host')).toContainText('5 of 5 replied')
    await tab(other, 'Best times')
    await expect(other.locator('.find-results')).toContainText(
      (await s.get()).group.players[4].courtName!,
    )
    await expect(button(other, 'We’ve booked it')).toHaveCount(0)
    await expect(button(other, 'Close this poll')).toHaveCount(0)
    await expect(page.locator('.find-result').first()).toHaveAttribute('data-choice', key)
    await expect(page.locator('.find-result').first()).toContainText(
      (await s.get()).group.players[3].courtName!,
    )
    await button(page, 'We’ve booked it').click()
    const save = button(page, 'Tell everyone')
    const checkbox = page.locator('.court-confirm')
    await expect(page.locator('.booking-page .ask-cap time')).toHaveAttribute('datetime', day)
    await expect(page.locator('.when-clock input[type=date]')).toHaveCount(0)
    await expect(page.locator('.booking-page input[type=time]')).toHaveValue('19:00')
    await expect(save).toBeDisabled()
    await page.locator('.booking-page input[type=time]').fill('15:00')
    await expect(page.locator('.booking-page [role=alert]')).toContainText('selected slot')
    await page.locator('.booking-page input[type=time]').fill('18:30')
    await checkbox.click()
    await expect(save).toBeEnabled()
    await s.act(3, { type: 'windowVote', poll: p.id, previous: [key], choices: [] })
    await expect(page.locator('.booking-page [role=alert]')).toContainText('Fewer than four')
    await expect(save).toBeDisabled()
    expect((await s.get()).group.games).toHaveLength(0)
    await s.act(3, { type: 'windowVote', poll: p.id, previous: [], choices: [key] })
    await expect(save).toBeEnabled()
    await fits(page)
    await save.click()
    await expect(page).toHaveURL(/\/match\//)
    await expect(other.getByText('This poll is closed.')).toBeVisible()
    const latest = (await s.get(1)).group
    expect(latest.windows).toEqual([])
    expect(latest.games).toHaveLength(1)
    expect(latest.games[0]).toMatchObject({ answers: {}, slots: [], records: [], day, time: '18:30' })
    await fits(other)
  } finally {
    await s.cleanup()
  }
})

test('long poll, bulk evenings, saved draft isolation, and a player declining every time', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    const start = s.booking.day
    const { windowId } = await s.act(1, { type: 'findGame', from: start, to: shift(start, 30) })
    await s.via(0, '')
    await page
      .getByRole('button', { name: /Pick times|Pick your nights|See everyone’s answers/ })
      .first()
      .click()
    await expect(page.locator('.find-cell')).toHaveCount(21)
    if (await page.locator('.sweep-grid').isVisible()) {
      await expect(page.locator('.sweep-grid [tabindex="0"]')).toHaveCount(1)
      await page.locator('.sweep-grid [tabindex="0"]').press('e')
    } else await button(page, 'Any evening').click()
    await expect(page.locator('.find-save')).toContainText('31 selected')
    await s.act(1, { type: 'windowVote', poll: windowId!, choices: [start + '-am'], previous: null })
    await expect(page.locator('.find-host')).toContainText('1 of 5 replied')
    await button(page, 'Next').click()
    await expect(page.locator('.find-cell[aria-pressed=true]')).toHaveCount(7)
    await button(page, 'Send my times').click()
    await expect(page.locator('.find-host')).toContainText('2 of 5 replied')
    await tab(page, 'My times')
    await button(page, 'Clear').click()
    await s.act(0, {
      type: 'windowVote',
      poll: windowId!,
      choices: [start + '-am'],
      previous: Array.from({ length: 31 }, (_, i) => shift(start, i) + '-eve'),
    })
    await button(page, 'View latest reply').click()
    await expect(page.locator('.find-save')).toContainText('1 selected')
    await button(page, 'Clear').click()
    await button(page, 'None of these work').click()
    await expect(page.locator('.paint-summary')).toContainText('None of these work')
    await tab(page, 'Best times')
    await expect(page.locator('.ask-hold')).toContainText('Maya')
    await expect(page.locator('.ask-hold')).toContainText((await s.get()).group.players[4].courtName!)
    await fits(page)
    await button(page, 'Close this poll').click()
    await page
      .getByRole('alertdialog', { name: 'Close it' })
      .getByRole('button', { name: 'Close it', exact: true })
      .click()
    await expect(page).toHaveURL(s.paths + 'matches')
    await expect(page.locator('.find-preview')).toHaveCount(0)
    expect((await s.get(1)).group.games).toHaveLength(0)
  } finally {
    await s.cleanup()
  }
})

test('a full poll list gives the next step before a player fills out either form', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 4)
  try {
    for (let i = 0; i < 8; i++) {
      const from = shift(s.booking.day, i)
      await s.act(0, { type: 'findGame', from, to: from })
    }
    const warning = page.getByText(/Eight polls are open/)
    await s.via(0, 'find')
    await expect(warning).toBeVisible({ timeout: 4000 })
    await expect(button(page, 'Ask everyone')).toHaveCount(0)
    await fits(page)
    await expect(page.locator('.plan-info .night-row')).toHaveCount(8)
    await button(page, 'Back to Matches').click()
    await expect(page.locator('.night-ticket-row')).toHaveCount(8)
    await page.goto(s.paths + 'ask')
    await expect(warning).toBeVisible()
    await expect(button(page, 'Ask everyone')).toHaveCount(0)
    await button(page, 'View all').click()
    await expect(page.locator('.night-ticket-row')).toHaveCount(8)
    await page.goto(s.paths + 'book')
    await expect(warning).toHaveCount(0)
    await expect(button(page, 'Paste the message')).toBeEnabled()
    await expect(page.getByRole('button', { name: /^Type it in/ })).toBeEnabled()
  } finally {
    await s.cleanup()
  }
})

async function expectReplies(page: Page) {
  const replies = page.locator('.paint-squad .no-time')
  await expect(replies.filter({ hasText: 'Hasn’t said' })).toHaveCount(3)
  await expect(replies.filter({ hasText: 'None of these work' })).toHaveCount(1)
  const clipped = await replies.evaluateAll(async (labels) => {
    await document.fonts.ready
    return labels.flatMap((label) => {
      const panel = label.closest('.paint-squad')!.getBoundingClientRect()
      const name = label.parentElement!.querySelector('[role=rowheader]')!.getBoundingClientRect()
      const text = document.createRange()
      text.selectNodeContents(label)
      const box = text.getBoundingClientRect()
      return box.width > 0 && box.left >= name.right && box.right <= panel.right
        ? []
        : [label.textContent]
    })
  })
  expect.soft(clipped, 'Every reply should be readable beside the player name').toEqual([])
}

test('The calendar, whole days and time slots each have room for a press', async ({ page, browser }) => {
  const s = await players(browser, page, 5)
  try {
    const check = async (selector: string) => {
      const buttons = page.locator(selector)
      await expect(buttons.first()).toBeVisible()
      const sizes = await buttons.evaluateAll(async (nodes) => {
        await document.fonts.ready
        const boxes = nodes.map((el) => el.getBoundingClientRect())
        return {
          count: boxes.length,
          width: Math.min(...boxes.map((box) => box.width)),
          height: Math.min(...boxes.map((box) => box.height)),
        }
      })
      console.log('Press area', page.viewportSize()!.width, selector, JSON.stringify(sizes))
      expect.soft(Math.min(sizes.width, sizes.height), selector).toBeGreaterThanOrEqual(44)
    }
    await s.via(0, 'find')
    for (const width of [320, 363, 364, 390, 760, 820, 1100, 1280]) {
      await page.setViewportSize({ width, height: 844 })
      await check('.ask-dates button:enabled')
      await check('.paint-day > button:first-child')
      await check('.paint-day .find-cell')
      await fits(page)
      await picture(page, 'pick-days-' + width)
    }
    const from = s.booking.day
    const { windowId } = await s.act(0, { type: 'findGame', from, to: shift(from, 6) })
    await s.act(1, { type: 'windowVote', poll: windowId!, choices: [], previous: null })
    await s.via(0, 'find/' + windowId)
    for (const width of [1100, 1180, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await check('.paint-stamps button')
      await check('.paint-hours button')
      await check('.sweep-grid .find-cell')
      await check('.sweep-grid [role=rowheader] button')
      await check('.paint-shortcuts button')
      await fits(page)
      const choices = page.locator('.sweep-grid .find-cell')
      const first = choices.first()
      const last = choices.last()
      await first.press('End')
      await expect(last).toBeFocused()
      await expect(last).toBeInViewport({ ratio: 0.99 })
      await last.click()
      await expect(last).toHaveAttribute('aria-pressed', 'true')
      await picture(page, 'poll-end-' + width)
      await last.press('Home')
      await expect(first).toBeFocused()
      await expect(first).toBeInViewport({ ratio: 0.99 })
      await first.click()
      await expect(first).toHaveAttribute('aria-pressed', 'true')
      await expectReplies(page)
      await picture(page, 'poll-grid-' + width)
      await button(page, 'Clear').click()
    }
  } finally {
    await s.cleanup()
  }
})

// The last time on a day can fit beside the names even when its date is hidden.
async function timeAndDateVisible(el: Element) {
  await new Promise(requestAnimationFrame)
  const box = el.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const panel = el.closest('.paint-squad')!
  const dates = panel.querySelector('.paint-stamps')!
  const day = Array.from(dates.querySelectorAll('button')).find((button) => {
    const rect = button.getBoundingClientRect()
    return rect.left <= x && x <= rect.right
  })
  if (!day) return false
  const range = document.createRange()
  range.selectNodeContents(day)
  const label = range.getBoundingClientRect()
  return (
    label.width > 0 &&
    label.left >= dates.firstElementChild!.getBoundingClientRect().right &&
    label.right <= panel.getBoundingClientRect().right &&
    [box.left + 1, box.right - 1].every((edge) => el.contains(document.elementFromPoint(edge, y)))
  )
}

test('The whole week stays reachable beside the player names', async ({
  page,
  browser,
  browserName,
}) => {
  const backwards = 'Shift+' + (await buttonTab(page, browserName))
  const s = await players(browser, page, 5)
  try {
    const from = s.booking.day
    const { windowId } = await s.act(0, { type: 'findGame', from, to: shift(from, 6) })
    await s.act(1, { type: 'windowVote', poll: windowId!, choices: [], previous: null })
    await s.via(0, 'find/' + windowId)
    const choices = page.locator('.sweep-grid .find-cell')
    for (const width of [1100, 1180, 1280, 1340, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(choices).toHaveCount(21)
      await choices.first().press('End')
      await expect(choices.last()).toBeFocused()
      const corners = await page.locator('.paint-squad').evaluate((panel) => {
        const edge = panel.getBoundingClientRect().left
        const until = panel.querySelector('[role=rowheader]')!.getBoundingClientRect().right
        return ['.paint-stamps', '.paint-hours', '.find-cell'].filter((selector) => {
          const rect = panel.querySelector(selector)!.getBoundingClientRect()
          for (let x = edge + 6; x < until; x += 8) {
            if (document.elementFromPoint(x, rect.top + rect.height / 2)?.closest('button')) return true
          }
          return false
        })
      })
      expect.soft(corners, 'The pinned column must not toggle a time').toEqual([])
      await expectReplies(page)
      for (const key of ['ArrowLeft', 'ArrowRight']) {
        const missed: number[] = []
        for (let step = 0; step <= 20; step++) {
          if (step) await page.keyboard.press(key)
          const index = key === 'ArrowLeft' ? 20 - step : step
          const cell = choices.nth(index)
          await expect(cell).toBeFocused()
          if (!(await cell.evaluate(timeAndDateVisible))) missed.push(index)
        }
        expect.soft(missed, width + ' ' + key).toEqual([])
      }
      const hours = page.locator('.paint-hours button')
      const hidden: number[] = []
      for (let i = 20; i >= 0; i--) {
        await page.keyboard.press(backwards)
        const hour = hours.nth(i)
        await expect(hour).toBeFocused()
        if (!(await hour.evaluate(timeAndDateVisible))) hidden.push(i)
      }
      expect.soft(hidden, width + ' time headings').toEqual([])
      await fits(page)
    }
  } finally {
    await s.cleanup()
  }
})

test('paint and erase with one gesture, keep it local and send only the chosen times', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 4)
  try {
    const from = s.booking.day,
      to = shift(from, 6)
    const { windowId } = await s.act(0, { type: 'findGame', from, to })
    await s.via(0, 'find/' + windowId)
    const choices = page.locator('.find-cell')
    await expect(choices).toHaveCount(21)
    const active = page.locator('.find-cell[aria-pressed=true]')
    const first = choices.first()
    await first.press('Space')
    await first.press('Shift+ArrowRight')
    await expect(active).toHaveCount(2)
    await button(page, 'Clear').click()
    const stroke = async () => {
      await first.scrollIntoViewIfNeeded()
      const a = (await first.boundingBox())!,
        b = (await choices.nth(2).boundingBox())!
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 15 })
      await page.mouse.up()
    }
    await stroke()
    await expect(active).toHaveCount(3)
    await stroke()
    await expect(active).toHaveCount(0)
    expect((await s.get()).group.windows![0].votes[s.roster[0]]).toBeUndefined()
    await choices.nth(1).press('Space')
    await button(page, 'Send my times').click()
    await expect(page.locator('.find-host')).toContainText('1 of 4 replied')
    expect((await s.get()).group.windows![0].votes[s.roster[0]]).toEqual([from + '-pm'])
  } finally {
    await s.cleanup()
  }
})

test('The fourth yes crosses the net while smaller piles stay entirely below it', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 6)
  try {
    const start = s.booking.day
    const { windowId } = await s.act(1, { type: 'findGame', from: start, to: shift(start, 6) })
    // From Monday to Sunday (whatever the week starts on), keep one more
    // person in each morning slot. The first has no votes, the last has five.
    for (let i = 1; i <= 5; i++)
      await s.act(i, {
        type: 'windowVote',
        poll: windowId!,
        previous: null,
        choices: Array.from({ length: 6 - i }, (_, j) => shift(start, i + j) + '-am'),
      })
    await s.via(0, 'find/' + windowId)
    for (const width of [820, 1180, 1440]) {
      await page.setViewportSize({ width, height: width === 820 ? 1180 : 900 })
      await expect(page.locator('.find-cell')).toHaveCount(21)
      const stacks = page.locator('.court-stacks')
      if (width < 1100) await expect(stacks).toHaveCount(0)
      else await expect(stacks).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await picture(page, 'poll-' + width)
      if (width >= 1100) {
        const more = page.locator('.closest .avatar.extras')
        await expect(more).toHaveText('+1')
        for (const colorScheme of ['dark', 'light'] as const) {
          await page.emulateMedia({ colorScheme })
          await expect(page.locator('html')).toHaveAttribute(
            'data-theme',
            colorScheme === 'dark' ? 'night' : 'day',
          )
          await picture(page, 'extra-player-' + colorScheme + '-' + width)
          const ratio = await contrast(more)
          console.log('Extra player', colorScheme, width, ratio)
          expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
        }
      }
      for (let n = 0; n <= 5; n++) {
        const cell = page.locator('[data-slot="' + shift(start, n) + '-am"]')
        await expect(cell).toHaveAttribute('data-players', String(n))
        if (width < 1100) {
          await expect(cell.locator('.avatar')).toHaveCount(Math.min(4, n))
          await expect(cell.locator('.paint-ready')).toHaveCount(n >= 4 ? 1 : 0)
        } else {
          const pile = stacks.locator(':scope > div').nth(3 * n)
          await expect(pile.locator('.avatar')).toHaveCount(n)
          const above = await pile.evaluate((node) => {
            const parent = node.parentElement!
            const bottom = parseFloat(getComputedStyle(parent, '::before').bottom)
            const net = parent.getBoundingClientRect().bottom - bottom
            return Array.from(node.querySelectorAll('.avatar')).filter(
              (coin) => coin.getBoundingClientRect().top < net,
            ).length
          })
          console.log('Availability', width, n, above)
          expect.soft(above).toBe(Math.max(0, n - 3))
        }
      }
      await fits(page)
    }
  } finally {
    await s.cleanup()
  }
})
