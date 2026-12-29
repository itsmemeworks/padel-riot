import { test, expect, type Page } from '@playwright/test'
import { players, fits } from './match-players'
import { buttonTab, contrast, picture } from './readability'
import { shift } from '../shared/model'

const tap = (p: Page, name: string) => p.getByRole('button', { name, exact: true })

test('a short squad can book a second court early but receives no automatic replies', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 3)
  try {
    await s.via(0, 'book')
    await page.getByRole('button', { name: /^Type it in/ }).click()
    await expect(page.locator('.when-place')).toContainText('You’ll need eight yeses to pick teams')
    await page.getByLabel('Two courts', { exact: true }).check()
    await expect(page.locator('.two-ticket')).toBeVisible()
    await expect(tap(page, 'Tell everyone')).toBeDisabled()
    await page
      .locator('.when-place .when-picks')
      .getByRole('button', { name: '1', exact: true })
      .first()
      .click()
    const second = page.getByLabel('Second court', { exact: true })
    await second.fill('1')
    await expect(tap(page, 'Tell everyone')).toBeDisabled()
    await second.fill('West')
    await expect(tap(page, 'Tell everyone')).toBeEnabled()
    await fits(page)
    await tap(page, 'Tell everyone').click()
    await expect(tap(page, 'See the match')).toBeVisible()
    expect((await s.get()).group.games[0]).toMatchObject({
      court: '1',
      secondCourt: 'West',
      answers: {},
      slots: [],
    })
  } finally {
    await s.cleanup()
  }
})
test('the locked four keeps their replies, pair and time when the booker edits the details', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    const game = (await s.act(1, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 5; i++) await s.act(i, { type: 'answer', game, yes: i !== 4 })
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: true })
    await s.act(0, { type: 'pair', game })
    const previous = (await s.get()).group.games[0]
    const owner = await s.via(1, 'match/' + game + '/details')
    await tap(owner, 'Change the booking').click()
    await expect(
      owner.getByRole('heading', { name: 'The four’s picked. The time’s fixed.' }),
    ).toBeVisible()
    await expect(
      owner.getByText('Change the place, court or link. Everyone’s replies stay.'),
    ).toBeVisible()
    await expect(owner.locator('input[type=time],input[type=date],.time-picks')).toHaveCount(0)
    await expect(tap(owner, 'Cancel this match')).toHaveCount(0)
    await tap(owner, '3').click()
    await fits(owner)
    await tap(owner, 'Save').click()
    await expect(owner).toHaveURL(s.paths + 'match/' + game)
    expect((await s.get()).group.games[0]).toMatchObject({
      court: '3',
      answers: previous.answers,
      starts: previous.starts,
      slots: previous.slots,
      paired: previous.paired,
    })
    const other = await s.via(3, 'edit/' + game)
    await expect(other.locator('.when-parts')).toHaveCount(0)
    await expect(tap(other, 'View match')).toBeVisible()
  } finally {
    await s.cleanup()
  }
})
test('preview a move, restore the original start and see the warning disappear. Cancellation stays separate from court hire', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 3; i++) await s.act(i, { type: 'answer', game, yes: i !== 2 })
    await s.via(0, 'edit/' + game)
    await tap(page, 'Half an hour later').click()
    await expect(page.locator('.change-replies')).toContainText('3 → 0')
    await expect(page.locator('.change-replies .avatar')).toHaveCount(3)
    await tap(page, 'Half an hour earlier').click()
    await expect(page.locator('.change-replies')).toHaveCount(0)
    await tap(page, 'Cancel this match').click()
    const box = page.getByRole('alertdialog')
    await expect(box).toContainText('This doesn’t cancel the court.')
    await tap(page, 'Keep it').click()
    expect((await s.get()).group.games[0].cancelled).toBeFalsy()
    await tap(page, 'Half an hour later').click()
    await fits(page)
    await tap(page, 'Move it and ask again').click()
    await expect(page).toHaveURL(s.paths + 'match/' + game)
    expect((await s.get()).group.games[0].answers).toEqual({})
  } finally {
    await s.cleanup()
  }
})

test('A called-off booking tells another player which court remains booked and who cancelled', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    await s.act(0, { type: 'remove', game })
    const p = await s.via(1, 'match/' + game)
    const reason = p.locator('.missing-night .empty-reason')
    const date = new Date(s.booking.day + 'T12:00Z').toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    })
    await expect(reason).toContainText('This one’s off.')
    await picture(p, 'cancelled')
    for (const word of [
      date,
      '14:00',
      '15:30',
      'Harbour',
      'West',
      'Maya called it off.',
      'The court itself stays booked with the club.',
    ])
      await expect.soft(reason).toContainText(word, { timeout: 400 })
    await fits(p)
    await p.goto(s.paths + 'inbox')
    const notice = p.locator('button[data-ticket="' + game + '"]').filter({ hasText: 'Match cancelled' })
    await expect(notice).toBeVisible()
    await picture(p, 'cancelled-ticket')
    await notice.click()
    await expect(p).toHaveURL(s.paths + 'match/' + game)
    await expect(reason).toContainText(date)
  } finally {
    await s.cleanup()
  }
})

test('Tab and Shift-Tab keep the booking link and court choice clear of Save', async ({
  page,
  browser,
  browserName,
}) => {
  const tab = await buttonTab(page, browserName)
  const s = await players(browser, page, 5)
  try {
    const booking = { ...s.booking, day: shift(s.booking.day, -2) }
    const game = (await s.act(0, { type: 'book', booking })).game!
    const softly = expect.configure({ soft: true })
    await s.via(0, 'edit/' + game)
    const choices = page.locator('.when-place .when-picks').filter({ has: tap(page, 'Other') })
    const courts = page.getByRole('checkbox', { name: 'Two courts', exact: true })
    const link = page.locator('.change-link input[type=url]')
    const cancel = tap(page, 'Cancel this match')
    const save = tap(page, 'Save')
    await choices.getByRole('button', { name: '1', exact: true }).click()
    await expect(save).toBeEnabled()
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    for (const [width, height] of [
      [1440, 900],
      [820, 1180],
    ]) {
      await page.setViewportSize({ width, height })
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme })
        await page.mouse.move(width - 8, 8)
        await choices.getByRole('button', { name: 'Other', exact: true }).focus()
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        for (const key of [tab, 'Shift+' + tab]) {
          const fields = key === tab ? [courts, link, cancel, save] : [cancel, link, courts]
          for (const field of fields) {
            await page.keyboard.press(key)
            await expect(field).toBeFocused()
            const name = [width, colorScheme, key, field.toString()].join(' ')
            const visible = () =>
              field.evaluate((el) => {
                const mark = el.matches('[type=checkbox]') ? el.nextElementSibling! : el
                const bar = el.closest('.change-booking')!.querySelector('.ask-act')!
                const css = getComputedStyle(mark)
                const ring = parseFloat(css.outlineWidth) + parseFloat(css.outlineOffset)
                const box = mark.getBoundingClientRect()
                const limit = bar.contains(mark) ? innerHeight : bar.getBoundingClientRect().top
                if (ring <= 0 || box.top < ring || box.bottom + ring > limit) return false
                const grid = [0.15, 0.5, 0.85]
                return grid.every((x) =>
                  grid.every((y) => {
                    const hit = document.elementFromPoint(box.x + box.width * x, box.y + box.height * y)
                    return mark.contains(hit) || el.contains(hit)
                  }),
                )
              })
            await softly.poll(visible, { message: name, timeout: 1500 }).toBe(true)
            if (field === courts) {
              const ring = await contrast(page.locator('.when-place .mark-box'), 'outline')
              console.log('Booking focus', name, ring.toFixed(3))
              expect.soft(ring, name).toBeGreaterThanOrEqual(3)
            }
            if (field === link) await picture(page, 'link-' + width + '-' + colorScheme + '-' + key)
          }
        }
        await page.keyboard.press('Shift+' + tab)
        const other = choices.getByRole('button', { name: 'Other', exact: true })
        await expect(other).toBeFocused()
        const time = page.getByLabel('Start time', { exact: true })
        await expect(other).toHaveCSS('outline-style', 'solid')
        const inset = await contrast(other, 'inset')
        await time.focus()
        await expect(time).toBeFocused()
        await expect(time).toHaveCSS('outline-style', 'solid')
        const outer = await contrast(time, 'outline')
        console.log('Court and time outlines', width, colorScheme, inset.toFixed(3), outer.toFixed(3))
        expect.soft(inset).toBeGreaterThanOrEqual(3)
        expect.soft(outer).toBeGreaterThanOrEqual(3)
      }
    }
    expect((await s.get()).group.games[0].court).toBe(s.booking.court)
  } finally {
    await s.cleanup()
  }
})

test('A fixed strip keeps Save on its own surface and both booking clocks stay centred', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 5)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (const form of ['edit/' + game, 'ask']) {
      const edit = form.startsWith('edit')
      await s.via(0, form)
      const field = page.getByLabel('Start time', { exact: true })
      const minus = tap(page, 'Half an hour earlier'),
        plus = tap(page, 'Half an hour later')
      await expect(field).toBeVisible()
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 820 ? 1180 : width === 1440 ? 900 : 844 })
        for (const colorScheme of ['light', 'dark'] as const) {
          await page.emulateMedia({ colorScheme })
          await page.evaluate(() => window.scrollTo(0, 0))
          await picture(page, (edit ? 'edit' : 'ask') + '-' + width + '-' + colorScheme)
          const face = page.locator('.clock-field > span')
          if (await face.isVisible()) {
            await expect(face).toHaveText(await field.inputValue())
            const x = await face.evaluate((el) => {
              const text = document.createRange()
              text.selectNodeContents(el)
              const r = text.getBoundingClientRect()
              return r.x + r.width / 2
            })
            const a = (await minus.boundingBox())!,
              b = (await plus.boundingBox())!
            const delta = Math.abs(x - (a.x + a.width + b.x) / 2)
            console.log('Clock centre', width, colorScheme, edit ? 'edit' : 'ask', delta)
            expect.soft(delta).toBeLessThanOrEqual(1.5)
          } else {
            expect.soft(await face.count()).toBe(1)
          }
          if (edit) {
            const bar = page.locator('.change-booking .ask-act')
            const label = page.locator('.when-preview > strong')
            const layer = await bar.evaluate((el) => getComputedStyle(el).backgroundColor)
            expect.soft(layer).not.toMatch(/transparent|rgba\(/)
            const save = tap(page, 'Save')
            await expect(save).toBeDisabled()
            await expect.soft(save).toHaveCSS('opacity', '1', { timeout: 300 })
            if (width >= 820) {
              await expect(label).toBeVisible()
              const ratio = await contrast(label)
              console.log('Booking preview', width, colorScheme, ratio)
              expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
            }
          }
          await fits(page)
        }
      }
      const original = await field.inputValue()
      await field.press('ArrowUp')
      await expect(field).not.toHaveValue(original)
      await field.press('ArrowDown')
      await expect(field).toHaveValue(original)
      await minus.click()
      await expect(field).not.toHaveValue(original)
      await plus.click()
      await expect(field).toHaveValue(original)
    }
  } finally {
    await s.cleanup()
  }
})
