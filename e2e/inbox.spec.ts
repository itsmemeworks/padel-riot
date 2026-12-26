import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { HOUR, localTime } from '../shared/model'

it('only the night you open looks read, and the action changes as four reply', async ({ page }) => {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, group, members } = await h.squad(5, true)
    const book = async (days: number) =>
      (
        await admin.act({
          type: 'book',
          booking: {
            ...localTime(h.rt.now!() + 24 * days * HOUR),
            venue: 'Harbour',
            court: 'Court ' + days,
            minutes: 90,
            link: '',
          },
        })
      ).game!
    const near = await book(1),
      other = await book(2)
    for (const member of members) await member.act({ type: 'answer', game: near, yes: true })
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        u = new URL(req.url())
      if (u.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      const json = await members[1].hit(
        req.method() === 'POST' ? req.postDataJSON() : undefined,
        u.search,
      )
      await route.fulfill({ json })
    })
    await page.goto('/#s/' + group + '/inbox')
    const ticket = (id: string) => page.locator('[data-ticket="' + id + '"]')
    await expect(page.locator('.mail-ticket')).toHaveCount(2)
    await expect(page.getByText('Pick who sits out').first()).toBeVisible()
    await expect(ticket(other).getByRole('img', { name: 'Unread' })).toBeVisible()
    await ticket(near).focus()
    await page.keyboard.press('ArrowDown')
    await expect(ticket(other)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(ticket(near)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(new RegExp('/match/' + near + '/pick$'))
    await page.evaluate(() => history.back())
    await expect(ticket(near)).toBeVisible()
    await expect(ticket(near).getByRole('img', { name: 'Unread' })).toHaveCount(0)
    await expect(ticket(other).getByRole('img', { name: 'Unread' })).toBeVisible()
    const unread = async () => {
      const { board } = await members[1].get()
      return board!.group.notices.filter((n) => !n.read.includes(board!.me))
    }
    expect((await unread()).some((n) => n.game === other)).toBe(true)
    await page.getByRole('button', { name: 'Mark all read' }).click()
    await expect.poll(async () => (await unread()).length).toBe(0)
    await expect(page.locator('.mail-unread')).toHaveCount(0)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('a push receipt is not a delivery, and repair never disconnects a second squad', async ({ page }) => {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, group } = await h.squad(4, true)
    let tests = 0,
      repairs = 0
    await page.addInitScript(() => {
      const subscription = {
        toJSON: () => ({ fixture: true }),
        unsubscribe: async () => {
          Reflect.set(window, 'brokeAnotherSquad', true)
          return true
        },
      }
      const reg = { pushManager: { getSubscription: async () => subscription } }
      Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: Object.assign(new EventTarget(), {
          register: async () => reg,
          getRegistration: async () => reg,
          ready: Promise.resolve(reg),
        }),
      })
      if (!('PushManager' in window)) Object.defineProperty(window, 'PushManager', { value: class {} })
      Object.defineProperty(window, 'Notification', {
        configurable: true,
        value: { permission: 'granted' },
      })
    })
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        u = new URL(req.url()),
        b = req.method() === 'POST' ? req.postDataJSON() : undefined
      if (u.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      if (!b && !u.searchParams.has('group'))
        return route.fulfill({
          json: {
            lobby: {
              groups: [
                { id: group, name: 'Test', pending: false },
                { id: 'other', name: 'Away', pending: false },
              ],
            },
          },
        })
      if (b?.op === 'testPush') {
        tests++
        return route.fulfill({ json: { sent: true } })
      }
      if (b?.op === 'push') {
        if (b.subscription?.fixture) repairs++
        return route.fulfill({ json: {} })
      }
      const json = await admin.hit(b, u.search)
      if (json.board) {
        json.board.vapid = 'fixture-only'
        for (const d of json.board.devices) d.push = d.current
      }
      await route.fulfill({ json })
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#s/' + group + '/alerts')
    await expect(page.getByText('Alerts are on.')).toBeVisible()
    const cta = page.locator('.signal-actions').getByRole('button', { name: 'Send a test', exact: true })
    await expect(cta).toBeInViewport({ ratio: 1 })
    expect(
      await cta.evaluate((b) => {
        const r = b.getBoundingClientRect()
        return b.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 3))
      }),
    ).toBe(true)
    await expect(page.locator('.club-header')).toBeHidden()
    await expect(page.locator('.lock-face')).toContainText('There’s a new booking. Are you in?')
    const tap = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await tap('Send a test')
    await expect(page.getByText('Try it now.')).toBeVisible()
    expect(tests).toBe(0)
    await tap('Send a test')
    await expect(page.getByText('Sent. Did it turn up?')).toBeVisible()
    expect(tests).toBe(1)
    await tap('Nothing came')
    await tap('Set it up again and test')
    await expect(page.getByText('Sent. Did it turn up?')).toBeVisible()
    expect(repairs).toBe(1)
    expect(tests).toBe(2)
    expect(await page.evaluate(() => Reflect.get(window, 'brokeAnotherSquad'))).toBeFalsy()
    await tap('Yes, it’s here')
    await expect(page.getByText('Good. You’re set.')).toBeVisible()
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('a waiting player does not hide the next draw on a phone', async ({ page }) => {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, members, token, group } = await h.squad(5, true)
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(h.rt.now!() + 2 * 24 * HOUR),
          venue: 'The park',
          court: 'Two',
          minutes: 90,
          link: '',
        },
      })
    ).game!
    for (const member of members) await member.act({ type: 'answer', game, yes: true })
    await h.client().post({ op: 'join', name: 'Robin', courtName: 'Rob', token, group })
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        u = new URL(req.url())
      if (u.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      await route.fulfill({
        json: await admin.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, u.search),
      })
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#s/' + group + '/inbox')
    const gate = page.getByTestId('join-request')
    await expect(gate).toBeVisible()
    const action = page.getByRole('button', { name: 'Pick who sits out', exact: true })
    await expect(action).toBeVisible()
    const box = await action.boundingBox()
    expect(box!.y + box!.height).toBeLessThan((await gate.boundingBox())!.y)
    await expect(action).toBeInViewport({ ratio: 1 })
    await gate.getByRole('button', { name: /Not sure it’s Rob/ }).click()
    await expect(page.getByRole('dialog')).toContainText('●')
    await page.keyboard.press('Escape')
    await gate.getByRole('button', { name: 'Let Rob in' }).click()
    await expect(gate).toHaveCount(0)
    await expect(action).toBeVisible()
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
