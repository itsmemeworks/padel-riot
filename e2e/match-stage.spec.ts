import { expect, type Locator, type Page } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { round } from '../shared/play'
import { parseScore } from '../shared/csv'
import { localTime, HOUR } from '../shared/model'
import { picture } from './readability'

async function stage(page: Page, n: number) {
  const h = make(':memory:', n)
  h.advance(Date.now() - h.rt.now!())
  const { members, admin, group } = await h.squad(n, true)
  const game = (
    await admin.act({
      type: 'book',
      booking: {
        ...localTime(h.rt.now!() + 36 * HOUR),
        venue: 'Rally',
        court: 'Court 2',
        minutes: 90,
        link: '',
      },
    })
  ).game!
  let visitor = admin
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/riot**', async (r) => {
    const req = r.request(),
      url = new URL(req.url())
    if (url.searchParams.has('wait')) return r.fulfill({ json: { unchanged: true } })
    await r.fulfill({
      json: await visitor.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, url.search),
    })
  })
  const open = async (i = 0, home = false) => {
    visitor = members[i]
    await page.goto('about:blank')
    await page.goto('/#s/' + group + (home ? '' : '/match/' + game))
    await expect(page.locator('.main-body h1').first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
  }
  const reply = (i: number, yes = true) => members[i].act({ type: 'answer', game, yes })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  return {
    h,
    game,
    group,
    open,
    admin,
    button,
    members,
    reply,
    close: async () => {
      await page.unrouteAll({ behavior: 'wait' })
      h.db.close()
    },
  }
}
async function onScreen(control: Locator) {
  await expect(control).toBeVisible({ timeout: 3000 })
  const r = await control.evaluate((el) => {
    const { x, y, width, height, bottom, right } = el.getBoundingClientRect()
    const nav = document.querySelector('.tab-bar')!.getBoundingClientRect()
    return {
      top: y,
      clear: bottom <= (nav.y > innerHeight / 2 ? nav.y : innerHeight),
      width: document.documentElement.scrollWidth,
      full: right <= innerWidth && x >= 0,
      reachable: el.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
      scrollY,
    }
  })
  expect(r).toMatchObject({ width: 390, clear: true, full: true, scrollY: 0, reachable: true })
}
it('the next match action is above the phone tabs, even with sixteen replies', async ({ page }) => {
  const { members, admin, game, h, open, button, reply, close } = await stage(page, 16)
  try {
    await open()
    await onScreen(button('I’m in'))
    for (let i = 0; i < members.length; i++) {
      await members[i].act({ type: 'profile', name: 'Alexandra West ' + i, alias: '' })
      await reply(i)
    }
    await open()
    await onScreen(button('Pick who sits out'))
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await open()
    await onScreen(button('Watch the draw'))
    await button('Just tell me').click()
    await onScreen(button('Sort the teams'))
    await admin.act({ type: 'pair', game })
    const { games, players } = (await admin.get()).board!.group
    const slots = games.find((m) => m.id === game)!.slots
    const ids = slots.map((id) => players.findIndex((p) => p.id === id))
    h.advance(37 * HOUR)
    await open(ids[0])
    await onScreen(button('Add the score').first())
    await members[ids[0]].act({ type: 'score', game, score: parseScore('6-4 6-2') })
    await open(ids[1])
    await onScreen(button('Review the score').first())
    await button('Review the score').first().click()
    await onScreen(button('That’s right'))
    const vote = round((await admin.get()).board!.group.games.find((m) => m.id === game)!)
    for (const i of ids.slice(1))
      await members[i].act({ type: 'approve', game, round: vote, change: false })
    await open(ids[0])
    const result = page.getByRole('dialog', { name: 'Score confirmed' })
    await result.getByRole('button', { name: 'Close' }).click()
    await expect(button('Share result')).toBeVisible()
    await expect(button('Details')).toHaveAttribute('aria-pressed', 'false')
  } finally {
    await close()
  }
})

it('one result gives both sides a singular streak label', async ({ page }) => {
  const { admin, h, open, close } = await stage(page, 5)
  try {
    const { players } = (await admin.get()).board!.group
    await admin.act({
      type: 'history',
      rows: [
        {
          booking: {
            ...localTime(h.rt.now!() - 48 * HOUR),
            venue: 'Rally',
            court: 'Court 2',
            minutes: 90,
            link: '',
          },
          slots: players.slice(0, 4).map((p) => p.id),
          score: parseScore('6-3 7-5'),
        },
      ],
    })
    for (const [side, label] of [
      [0, 'win'],
      [2, 'loss'],
    ] as const) {
      await open(side, true)
      await expect(page.locator('.streak-mark .night-number')).toHaveText('1 ' + label)
    }
    await open(4, true)
    await expect(page.locator('.streak-mark')).toHaveCount(0)
  } finally {
    await close()
  }
})

it('the busiest player sees their run and rest before five choose a four', async ({ page }) => {
  const { admin, h, members, open, reply, close } = await stage(page, 5)
  try {
    const { players } = (await admin.get()).board!.group
    await admin.act({
      type: 'history',
      rows: [1, 2, 3, 4].map((i) => ({
        booking: {
          ...localTime(h.rt.now!() - i * 48 * HOUR),
          venue: 'Rally',
          court: 'Court 2',
          minutes: 90,
          link: '',
        },
        slots: players.filter((_, index) => index !== i).map((p) => p.id),
        score: parseScore('6-3 7-5'),
      })),
    })
    for (let i = 0; i < members.length; i++) await reply(i)
    for (const home of [false, true]) {
      await open(1, home)
      const hint = page
        .locator('.night-hook .night-lead')
        .filter({ hasText: /played four since a rest, so .+’s due a rest\./ })
      await expect(hint).toBeVisible()
      await expect(hint.getByText(players[0].courtName!, { exact: true })).toHaveCount(2)
      // Keep both player links, without putting an organiser shield inside “Name’s”.
      await expect(hint.locator('button.person-link')).toHaveCount(2)
      await expect(hint.locator('.admin-mark')).toHaveCount(0)
    }
    await reply(0, false)
    await open(1)
    await expect(page.getByText(/due a rest\./)).toHaveCount(0)
  } finally {
    await close()
  }
})

it('only the organiser shares a nudge and the message follows outstanding replies', async ({ page }) => {
  const { admin, game, group, h, open, button, reply, close } = await stage(page, 5)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => Reflect.set(window, 'lastNudge', data.text),
    })
  })
  try {
    await reply(0)
    await reply(1, false)
    await reply(3)
    const before = (await admin.get()).board!.revision
    await open()
    const nudge = button('Nudge')
    await nudge.scrollIntoViewIfNeeded()
    await expect(nudge).toBeInViewport()
    await nudge.click()
    await expect(page.getByRole('dialog', { name: 'Give them a nudge' })).toContainText('Ab, Ad')
    expect(await page.evaluate(() => Reflect.get(window, 'lastNudge'))).toBeUndefined()
    const address = page.locator('.nudge-copy small')
    // The public domain is useful confirmation. Only the delivered text needs the private match path.
    await expect(address).toContainText(new URL(page.url()).host)
    await expect(address).not.toContainText(group)
    await expect(address).not.toContainText(game)
    expect(await address.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    await expect(button('Copy the message')).toBeVisible()
    await button('Choose where to send it').click()
    const text = await page.evaluate(() => Reflect.get(window, 'lastNudge') as string)
    expect(text).toContain('Ab, Ad')
    expect(text).not.toMatch(/#join|#device|Aa|Ac|Liv/)
    expect(text).toContain('Court 2')
    expect(new URL(text.split('\n').at(-1)!).hash).toBe('#s/' + group + '/match/' + game)
    expect((await admin.get()).board!.revision).toBe(before)
    await open(1)
    await expect(nudge).toHaveCount(0)
    await reply(2)
    await open()
    await nudge.click()
    await button('Choose where to send it').click()
    expect(await page.evaluate(() => Reflect.get(window, 'lastNudge'))).not.toContain('Ab')
    h.advance(37 * HOUR)
    await open()
    await expect(nudge).toHaveCount(0)
  } finally {
    await close()
  }
})

it('Home puts the right opponent’s score above the fold before the next booking', async ({ page }) => {
  const { members, admin, game, h, open, button, reply, close } = await stage(page, 4)
  try {
    for (let i = 0; i < 4; i++) await reply(i)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    const { games, players } = (await admin.get()).board!.group
    const [first, , opponent] = games
      .find((m) => m.id === game)!
      .slots.map((id) => players.findIndex((p) => p.id === id))
    h.advance(38 * HOUR)
    await members[first].act({ type: 'score', game, score: parseScore('6-1 7-6') })
    await open(opponent, true)
    await onScreen(button('That’s right'))
    await expect(page.locator('.main-body')).toContainText(players[first].courtName!)
    await button('That’s right').click()
    await expect(button('That’s right')).toHaveCount(0)
    await expect
      .poll(
        async () => (await admin.get()).board!.group.games.find((m) => m.id === game)!.review!.approved,
      )
      .toContain(players[opponent].id)
  } finally {
    await close()
  }
})

it('a paired court opens up beside chat while an unpicked four stay at the net', async ({ page }) => {
  const { admin, game, open, reply, close } = await stage(page, 4)
  const court = page.locator('.match-body img.court-plate').first()
  const ratio = () => court.evaluate((el) => el.clientWidth / el.clientHeight)
  try {
    for (let i = 0; i < 4; i++) await reply(i)
    await page.setViewportSize({ width: 1440, height: 900 })
    await open()
    await expect.poll(ratio).toBeLessThan(1)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    const partner = (await admin.get()).board!.group.games.find((m) => m.id === game)!.slots[1]
    await admin.act({ type: 'pair', game, partner })
    await open()
    for (const [width, height] of [
      [1440, 900],
      [820, 1090],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      if (width === 390) await expect.poll(ratio).toBeLessThan(1)
      else {
        await expect.poll(ratio).toBeGreaterThan(1.8)
        await expect(page.locator('.match-hub .chat-room')).toBeVisible()
      }
      await expect(page.locator('.match-body .court-spot:not(.vacant)')).toHaveCount(4)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  } finally {
    await close()
  }
})

it('a new partnership has no invented record and confirmed pairs see their own wins', async ({
  page,
}) => {
  const { admin, game, open, h, reply, close } = await stage(page, 4)
  const stakes = page.locator('.partnerships')
  try {
    for (let i = 0; i < 4; i++) await reply(i)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    const first = (await admin.get()).board!.group.games.find((m) => m.id === game)!.slots
    await admin.act({ type: 'pair', game, partner: first[1] })
    await open()
    await expect(page.locator('.match-body img.court-plate')).toBeVisible()
    await expect(stakes).toHaveCount(0)
    const slots = (await admin.get()).board!.group.games.find((m) => m.id === game)!.slots
    await admin.act({
      type: 'history',
      rows: [
        {
          booking: {
            ...localTime(h.rt.now!() - 48 * HOUR),
            venue: 'Rally',
            court: 'Court 2',
            minutes: 90,
            link: '',
          },
          slots,
          score: parseScore('6-3 7-5'),
        },
      ],
    })
    await open()
    await page.locator('dialog.medal-moment').getByRole('button', { name: 'Close', exact: true }).click()
    await expect(stakes.getByRole('heading', { name: 'What’s riding on it' })).toBeVisible()
    await expect(stakes.locator('.partners-won')).toHaveText(['1 of 1', '0 of 1'])
    // Names inside a sentence must not leave tap-target padding before ’s.
    const words = stakes.locator('button:not(.face-link) .player-label')
    await expect(words).toHaveCount(3)
    expect(
      await words.evaluateAll((nodes) =>
        nodes.map((el) =>
          Math.round(el.parentElement!.getBoundingClientRect().right - el.getBoundingClientRect().right),
        ),
      ),
    ).toEqual([0, 0, 0])

    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    await expect(stakes.getByRole('button').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    await stakes.getByRole('button').first().click()
    await expect(page).toHaveURL(/player|profile|season/)
  } finally {
    await close()
  }
})

it('Details starts with everyone’s answers before the booking and a spoken date', async ({ page }) => {
  const s = await stage(page, 6)
  try {
    await s.reply(0)
    await s.reply(1)
    await s.reply(2)
    await s.reply(3, false)
    await s.open()
    const m = (await s.admin.get()).board!.group.games.find((row) => row.id === s.game)!
    const spoken = new Date(m.day + 'T12:00Z').toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    })
    await page.goto('/#s/' + s.group + '/match/' + s.game + '/details')
    const people = page.locator('.match-details .match-roll')
    const booking = page.locator('.match-details section.card').filter({ hasText: 'Booking' }).first()
    await expect(people).toContainText('3 in, 1 out, 2 quiet')
    await expect(people.locator('.night-row')).toHaveCount(6)
    for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: width === 820 ? 1180 : 844 })
      await page.evaluate(() => window.scrollTo(0, 0))
      await picture(page, 'details-' + width)
      await expect.soft(people).toBeInViewport({ timeout: 400 })
      const p = await people.boundingBox(),
        b = await booking.boundingBox()
      expect.soft(p && b && (p.y + p.height <= b.y + 1 || p.x + p.width <= b.x + 1)).toBe(true)
    }
    expect
      .soft(
        await page
          .locator('.match-details')
          .evaluate(
            (node) =>
              node
                .querySelector('.match-roll')!
                .compareDocumentPosition(node.querySelector('section.card')!) &
              Node.DOCUMENT_POSITION_FOLLOWING,
          ),
      )
      .toBe(4)
    await expect.soft(booking).toContainText(spoken, { timeout: 500 })
    await expect.soft(booking).not.toContainText(m.day, { timeout: 500 })
    await expect(booking.getByRole('button', { name: 'Change the booking' })).toBeVisible()
  } finally {
    await s.close()
  }
})

it('the first match guide opens the booking before and after the teams are drawn', async ({ page }) => {
  const { admin, group, h, game, open, reply, close } = await stage(page, 4)
  try {
    for (let i = 0; i < 4; i++) await reply(i)
    const read = async () => (await admin.get()).board!.group.games.find((m) => m.id === game)!
    const home = () => open(0, true)
    async function follow(title: string) {
      await home()
      const step = page
        .locator('button.night-row')
        .filter({ has: page.getByText(title, { exact: true }) })
      const previous = page.url()
      await step.click()
      await expect(page).not.toHaveURL(previous)
      expect(new URL(page.url()).hash).toBe('#s/' + group + '/match/' + game)
      await expect(page.locator('.match-body')).toBeVisible()
      await expect(page.locator('.pretend-label, .pad-practice')).toHaveCount(0)
    }
    const booked = await read()
    await follow('Draw the teams')
    await follow('Call the score')
    expect((await read()).slots).toEqual([])
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    h.advance(booked.starts + 10000 - h.rt.now!())
    await page.clock.setFixedTime(new Date(h.rt.now!()))
    await follow('Draw the teams')
    await admin.act({ type: 'pair', game })
    const paired = await read()
    expect(paired.slots).toHaveLength(4)
    for (const title of ['Draw the teams', 'Turn up and play', 'Call the score']) await follow(title)
    expect(await read()).toEqual(paired)
  } finally {
    await close()
  }
})

it('a booked player can still choose either rehearsal without changing the game', async ({ page }) => {
  const { admin, game, open, close } = await stage(page, 4)
  try {
    const before = (await admin.get()).board!
    await open(0, true)
    const practice = page.getByRole('button', { name: /^One of you adds the score/ })
    await expect(practice).toContainText('Have a practice now')
    await practice.click()
    await expect(page).toHaveURL(/\/first\/practice$/)
    await expect(page.getByText('Pretend', { exact: true })).toBeVisible()
    await open(0, true)
    const replay = page.getByRole('button', { name: 'Try a pretend night', exact: true })
    await expect(replay).toHaveCount(1)
    await replay.scrollIntoViewIfNeeded()
    await picture(page, 'first-replay')
    await replay.click()
    await expect(page).toHaveURL(/\/first\/taste$/)
    await expect(page.locator('.pretend-label')).toHaveText('Pretend')
    const after = (await admin.get()).board!
    expect(after.group.games.find((m) => m.id === game)).toEqual(
      before.group.games.find((m) => m.id === game),
    )
    expect(after.revision).toBe(before.revision)
  } finally {
    await close()
  }
})
