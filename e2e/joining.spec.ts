import { sandboxClipboard, clipboard } from './entry'
import { lineCounts, picture, sheetInset } from './readability'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { expect, test as shared, type Page, type BrowserContext } from '@playwright/test'
import type { Reply } from '../shared/protocol.js'

// Each Playwright worker runs one of these scenarios at a time. Avoid pooling
// the real anonymous invite rate limit across otherwise unrelated actors.
let origin: string
const test = shared.extend({
  baseURL: async ({ browserName }, use, info) => {
    const worker = info.config.metadata.workerFixture
    const server = fork(
      worker ? 'scripts/riot-fixture.mjs' : 'build/server/node.js',
      worker ? [worker] : ['--dev', '--test'],
      {
        env: { ...process.env, PORT: '0', RIOT_USAGE: 'off' },
        stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
      },
    )
    try {
      const [hello] = await once(server, 'message', {
        signal: AbortSignal.timeout(worker ? 50000 : 15000),
      })
      if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(hello.origin))
        throw Error(browserName + ' requires a local test server')
      origin = hello.origin
      await use(origin)
    } finally {
      server.kill()
    }
  },
})
const it = test.extend({ serviceWorkers: 'block' })
async function send(ctx: BrowserContext, body: object) {
  const base = origin
  const r = await ctx.request.post(base + '/api/riot', {
    data: body,
    headers: { 'X-Riot': '1', origin: base },
  })
  const json = (await r.json()) as Reply
  expect(r.ok(), json.error).toBe(true)
  return json
}
async function invite(ctx: BrowserContext, capacity = 6) {
  const group = (
    await send(ctx, {
      op: 'create',
      data: {
        name: 'Tuesday Smashers',
        admin: 'Jules',
        settings: { capacity, chat: true, history: false, photos: true, venue: 'Secret court' },
      },
    })
  ).board!.group.id
  const token = (await send(ctx, { op: 'issue', kind: 'invite', group })).token!.value
  return { group, token, link: '/#join/' + group + '/' + token }
}
async function notice(page: Page, text: RegExp) {
  const msg = page.getByText(text).first()
  await expect(msg).toBeVisible()
  await expect(msg).toBeInViewport({ ratio: 1 })
}

test('a chat browser hands off only the checked invitation, never the surrounding URL', async ({
  page,
  browser,
}) => {
  const host = await browser.newContext()
  try {
    const { link } = await invite(host)
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'userAgent', { value: 'iPhone WhatsApp/2.26' }),
    )
    await sandboxClipboard(page)
    await page.goto('/?unrelated=discard' + link.slice(1))
    await page.getByRole('button', { name: 'Open this in your browser.' }).click()
    const guide = page.getByRole('dialog')
    await expect(guide).toContainText('Paste it into Safari or Chrome')
    await guide.getByRole('button', { name: 'Copy the link' }).click()
    const copy = await clipboard(page)
    const parsed = new URL(copy)
    expect(parsed.origin).toBe(origin)
    expect(parsed.searchParams.has('unrelated')).toBe(false)
    expect(parsed.hash === link.slice(1)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Open this in your browser.' })).toBeFocused()
  } finally {
    await host.close()
  }
})

test('invite survives reload, a taken nickname gets help in view and a waiting friend skips the form', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const host = await browser.newContext()
  try {
    const { link, token } = await invite(host)
    await page.goto(link)
    await expect(page.getByRole('heading', { name: /Jules wants you in\./ })).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Secret court')
    expect(page.url()).toContain(token)
    await page.reload()
    const input = page.locator('input[autocomplete=name]')
    await expect(input).toBeVisible()
    const submit = page.getByRole('button', { name: 'Ask to join', exact: true })
    await expect(submit).toBeInViewport({ ratio: 1 })
    const terms = page.locator('.door-note')
    await picture(page, 'invite-terms')
    if (test.info().config.metadata.edition === 'cloud') {
      await expect(terms).toContainText('Your free month starts when your organiser says yes.')
      await expect(terms).toContainText('four on court each need a £1.49 monthly pass')
      await expect(terms).not.toContainText('free to play')
      const popup = page.waitForEvent('popup')
      await terms.getByRole('link', { name: 'How passes work' }).click()
      const guide = await popup
      await expect(guide.locator('[data-copy=price]')).toBeInViewport()
      await expect(guide.locator('[data-copy=price]')).toContainText('£1.49')
      await picture(guide, 'price')
      await guide.close()
    } else {
      await expect(terms).toContainText('Jules has to say yes.')
      await expect(terms).not.toContainText('£')
      await expect(terms.getByRole('link', { name: 'How passes work' })).toHaveCount(0)
    }
    await input.fill('Jules')
    await submit.click()
    await notice(page, /Jules’s already in/)
    await expect(page.getByRole('alert')).toBeFocused()
    expect(page.url()).toContain(token)
    await input.fill('Sky')
    await submit.click()
    await expect(page.getByText('You’ve got a check number for that')).toBeVisible()
    await expect(page.locator('.big-code')).toBeHidden()
    expect(page.url()).not.toContain(token)
    await page.goto(link)
    await notice(page, /Your request’s in\. No second serve needed/)
    await expect(input).toHaveCount(0)
    await expect(page.getByText('You’ve got a check number for that')).toBeVisible()
    await expect(page.locator('.big-code')).toBeHidden()
    expect(page.url()).not.toContain(token)
  } finally {
    await host.close()
  }
})

test('iPhone Safari explains how to return after approval before the guest leaves', async ({
  page,
  browser,
}) => {
  const host = await browser.newContext()
  try {
    const { link, group } = await invite(host)
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'userAgent', { value: 'iPhone Safari' }),
    )
    await page.goto(link)
    await page.locator('input[autocomplete=name]').fill('Sky')
    await page.getByRole('button', { name: 'Ask to join', exact: true }).click()
    await expect(page.getByText('You’ve got a check number for that')).toBeVisible()
    await expect(page.locator('.waiting-alert')).toContainText('Keep this link', { timeout: 2000 })
    await page.getByRole('button', { name: 'Add to Home Screen' }).click()
    const sheet = page.getByRole('dialog')
    await expect(sheet).toContainText('Press Share in Safari')
    await expect(sheet).toContainText('Choose Add to Home Screen')
    await expect(sheet).toContainText('Open Padel Riot from there')
    await picture(page, 'waiting-install')
    const current = (await (await host.request.get('/api/riot?group=' + group)).json()) as Reply
    await send(host, { op: 'decide', group, accept: true, id: current.board!.pending[0].id })
    await expect(page.getByRole('heading', { name: /You’re in, Sky/ })).toBeVisible({ timeout: 12000 })
    await expect(sheet).toHaveCount(0)
    await picture(page, 'approved')
  } finally {
    await host.close()
  }
})

test('a returning member goes straight to their squad without flashing the form', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { link, token, group } = await invite(page.context())
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('input[autocomplete=name]'))
        document.documentElement.dataset.flashed = 'yes'
    }).observe(document, { childList: true, subtree: true })
  })
  await page.goto(link)
  await notice(page, /You’re already in Tuesday Smashers/)
  await expect(page).toHaveURL(new RegExp('#s/' + group + '$'))
  expect(page.url()).not.toContain(token)
  await expect(page.locator('html')).not.toHaveAttribute('data-flashed', 'yes')
})

test('a replaced invitation gives the next step in view without squad details', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const host = await browser.newContext()
  try {
    const { group, link } = await invite(host)
    await send(host, { op: 'issue', kind: 'invite', group })
    await page.goto(link)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await picture(page, 'replaced-invite')
    await notice(page, /This invite’s finished/)
    await expect(page.locator('.door-story')).toContainText('until the organiser replaces them')
    await expect(page.getByRole('heading', { name: 'This invite’s finished.' })).toBeFocused()
    await expect(page.getByRole('button', { name: 'Ask for a new link' })).toBeInViewport({ ratio: 1 })
    await expect(page.locator('body')).not.toContainText(/Jules|Tuesday Smashers|Secret court/)
    await page.getByRole('link', { name: 'I’ve got another link' }).click()
    await expect(page.getByRole('heading', { name: 'Got a link?' })).toBeVisible()
    await expect(page.locator('input[autocomplete=name]')).toHaveCount(0)
  } finally {
    await host.close()
  }
})

it('large squad photo stacks expand without revealing player names or overflowing on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const dot = 'data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs='
  await page.route('**/api/riot', (route) =>
    route.fulfill({
      json:
        route.request().method() === 'GET'
          ? { lobby: { groups: [], operator: false } }
          : {
              invitation: {
                squad: 'Rallies',
                organiser: 'Jules',
                players: 16,
                photos: Array(16).fill(dot),
              },
            },
    }),
  )
  await page.goto('/#join/12345678-1010-4010-8010-123456781010/' + 'g'.repeat(43))
  const portraits = page.locator('.door-faces img')
  await expect(page.locator('.court-disc img')).toHaveCount(4)
  await expect(portraits).toHaveCount(0)
  const toggle = page.getByRole('button', { name: /Player photos/ })
  await expect(toggle).toHaveText('Player photos · 16 +')
  await toggle.click()
  await expect(portraits).toHaveCount(16)
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(
    await portraits.evaluateAll((list) =>
      list.every((node) => !node.getAttribute('alt') && !node.getAttribute('title')),
    ),
  ).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await toggle.click()
  await expect(portraits).toHaveCount(0)
})

test('an organiser sends one private reconnect link that works in a fresh browser', async ({
  page,
  browser,
  baseURL,
}) => {
  const old = await browser.newContext({ baseURL })
  const spare = await browser.newContext({ baseURL })
  try {
    const { group, token } = await invite(page.context())
    await send(old, { op: 'join', name: 'Zoe', token, group })
    await sandboxClipboard(page)
    await page.goto('/#s/' + group + '/admin')
    const btn = (name: string) => page.getByRole('button', { name, exact: true })
    const panel = page.locator('[data-admin]:visible')
    await expect(page.locator('[data-admin=members]:visible').first()).toBeVisible()
    const order = await panel.evaluateAll((list) => list.map((node) => node.getAttribute('data-admin')))
    expect(order.indexOf('members')).toBeGreaterThanOrEqual(0)
    expect(order.indexOf('rules')).toBeGreaterThan(order.indexOf('members'))
    if (test.info().config.metadata.edition !== 'cloud') {
      expect(order.indexOf('storage')).toBeGreaterThan(order.indexOf('rules'))
      expect(order.indexOf('hosting')).toBeGreaterThan(order.indexOf('rules'))
    } else {
      expect(order).not.toContain('storage')
      expect(order).not.toContain('hosting')
    }
    await page.locator('[data-admin=invite]:visible').first().click()
    await page.getByRole('button', { name: /Zoe wants in/ }).click()
    const approve = btn('Let Zoe in')
    await expect(approve).toBeInViewport({ ratio: 1 })
    await approve.click()
    await expect(approve).toHaveCount(0)
    await page.goto('/#s/' + group + '/admin/members')
    await page.locator('.member-controls .member-choice').filter({ hasText: 'Zoe' }).click()
    await page.locator('[data-member=reconnect]').click()
    await btn('Make a private link').click()
    await expect(btn('Cancel this link')).toBeVisible()
    await btn('Copy link').click()
    const link = await clipboard(page)
    expect(
      link.startsWith(baseURL + '/#recover/' + group + '/') ||
        link.startsWith(baseURL + '/open#recover/' + group + '/'),
    ).toEqual(true)
    const fresh = await spare.newPage()
    await fresh.goto(link)
    await expect(fresh.getByRole('heading', { name: 'Is this you?' })).toBeVisible()
    await expect(fresh.getByRole('button', { name: 'Bring my profile back' })).toBeDisabled()
    await fresh.getByRole('checkbox', { name: 'This is my profile' }).check()
    await fresh.locator('form button.primary').first().click()
    await expect(fresh.getByRole('heading', { name: 'Welcome back, Zoe.' })).toBeVisible()
    await fresh.getByRole('button', { name: 'Save my new link' }).click()
    await expect(fresh.getByRole('dialog')).toContainText('Private link for Zoe')
    await expect(fresh.getByRole('dialog')).toContainText('Anyone who has it can sign in as you')
    await expect.poll(async () => (await old.request.get('/api/riot?group=' + group)).status()).toBe(403)
    await expect(btn('Make a private link')).toBeVisible()
    await expect(btn('Cancel this link')).toHaveCount(0)
    await expect(btn('Copy link')).toHaveCount(0)
  } finally {
    await old.close()
    await spare.close()
  }
})

test('a join alert approves the right friend in one tap with an optional private check', async ({
  page,
  browser,
}) => {
  const guest = await browser.newContext()
  const later = await browser.newContext()
  try {
    const { group, token } = await invite(page.context())
    await send(guest, { op: 'join', group, token, name: 'Zoe' })
    await send(later, { op: 'join', group, token, name: 'Ali' })
    await page.goto('/#s/' + group + '/inbox')
    const card = page.getByTestId('join-request').filter({ hasText: 'Zoe' })
    await expect(card).toBeVisible()
    await expect(page.locator('.confirm-code:visible')).toHaveCount(0)
    await card.getByRole('button', { name: 'Let Zoe in', exact: true }).click()
    await expect(card).toHaveCount(0)
    const current = async (ctx: BrowserContext) =>
      (await (await ctx.request.get('/api/riot?group=' + group)).json()) as Reply
    expect((await current(guest)).board?.group.players.some((p) => p.name === 'Zoe')).toBe(true)
    const second = page.getByTestId('join-request').filter({ hasText: 'Ali' })
    await second.getByText('Not sure it’s Ali?').click()
    await expect(page.locator('.confirm-code')).toHaveCount(0)
    await page.getByText('Show it', { exact: true }).click()
    const code = (await current(later)).waiting!.code
    await expect(page.locator('.confirm-code')).toHaveText(code)
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    await second.getByRole('button', { name: 'Say no' }).click()
    await page.getByRole('button', { name: 'Turn them away' }).click()
    await expect(page.getByTestId('join-request')).toHaveCount(0)
    const member = await guest.newPage()
    await member.goto('/#s/' + group + '/inbox')
    await expect(member.getByTestId('join-request')).toHaveCount(0)
    await expect(member.getByText('Ali wants in')).toHaveCount(0)
    await expect(member.locator('.confirm-code')).toHaveCount(0)
  } finally {
    await guest.close()
    await later.close()
  }
})

test('the waiting friend personalises their profile and enters the right squad on approval', async ({
  page,
  browser,
}) => {
  const admin = await browser.newContext()
  try {
    const { group, link } = await invite(admin)
    await page.goto(link)
    await page.getByLabel('Your name').fill('Zoe')
    await page.getByRole('button', { name: 'Ask to join' }).click()
    await expect(
      page.getByText('Jules’s been asked. The second they say yes, you’re on this court.'),
    ).toBeVisible()
    const entry = page.locator('.door-story')
    await expect(page.locator('.door-story .sr-only')).toHaveText('Tuesday Smashers')
    for (const colorScheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme })
      await expect
        .poll(() =>
          entry.evaluate((node) => {
            const probe = document.createElement('span')
            node.appendChild(probe)
            const correct = (sel: string, token: string) => {
              probe.style.color = 'var(--pr-' + token + ')'
              return getComputedStyle(probe).color === getComputedStyle(node.querySelector(sel)!).color
            }
            const result = correct('h1', 'headline') && correct('p', 'ink')
            probe.remove()
            return result
          }),
        )
        .toBe(true)
    }
    await page.getByText('Make your coin while you wait').click()
    await expect(page.locator('body')).not.toContainText('Secret court')
    await page.getByLabel('Catchphrase').fill('Vamos')
    await page.getByRole('button', { name: 'That’s me' }).click()
    await expect(page.getByText('“Vamos”')).toBeVisible()
    await page.reload()
    await page.getByText('“Vamos”').click()
    await expect(page.getByLabel('Catchphrase')).toHaveValue('Vamos')
    const read = async () =>
      ((await (await admin.request.get('/api/riot?group=' + group)).json()) as Reply).board!
    await send(admin, { op: 'decide', group, accept: true, id: (await read()).pending[0].id })
    await expect(page.getByRole('heading', { name: /You’re in, Zoe/ })).toBeVisible({ timeout: 10000 })
    expect((await read()).group.players.find((p) => p.name === 'Zoe')?.alias).toBe('Vamos')
  } finally {
    await admin.close()
  }
})

test('numbers stay private through a switch and withdrawal needs a second tap', async ({
  page,
  browser,
}) => {
  const host = await browser.newContext()
  try {
    const { group, token } = await invite(host)
    const pending = (
      await send(page.context(), { op: 'join', name: 'Clover Rose', courtName: 'Clover', group, token })
    ).waiting!
    await page.goto('/#s/' + group + '/start')
    await expect(page.getByRole('heading', { name: 'Nearly in.' })).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Secret court')
    await page.getByRole('button', { name: /Jules not sure/ }).click()
    await expect(page.locator('.big-code')).toHaveCount(0)
    await page.getByText('Show it', { exact: true }).click()
    await expect(page.locator('.big-code')).toHaveText(pending.code)
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    await expect(page.locator('.big-code')).toHaveCount(0)
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Take it back' }).click()
    await page.getByRole('button', { name: 'Keep waiting' }).click()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Nearly in.' })).toBeVisible()
    const organiser = await host.newPage()
    await organiser.goto('/#s/' + group + '/requests')
    await expect(organiser.getByTestId('join-request')).toContainText('Clover Rose')
    await organiser.getByRole('button', { name: /Not sure it’s Clover/ }).click()
    await expect(organiser.locator('.confirm-code')).toHaveCount(0)
    await organiser.getByText('Show it', { exact: true }).click()
    await expect(organiser.locator('.confirm-code')).toHaveText(pending.code)
    await organiser.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    await expect(organiser.locator('.confirm-code')).toHaveCount(0)
  } finally {
    await host.close()
  }
})

test('an organiser reviews a ticket and can replace it without losing a waiting player', async ({
  page,
  browser,
  baseURL,
}) => {
  const { group, token } = await invite(page.context())
  const guest = await browser.newContext({ baseURL })
  try {
    await send(guest, { op: 'join', group, token, name: 'Indi', courtName: 'Indi' })
    await page.goto('/#s/' + group + '/invite')
    const popup = page.getByRole('dialog')
    await expect(page.getByRole('heading', { name: /Who’s missing/i })).toBeVisible()
    await expect(page.locator('body')).not.toContainText('#join/')
    await page.getByRole('button', { name: /Swap it for a new link/ }).click()
    await expect(popup).toContainText('Indi keeps their place at the gate.')
    await expect(popup.getByRole('button', { name: 'Keep this one' })).toBeFocused()
    await popup.getByRole('button', { name: 'Stop the old link' }).click()
    await expect(page.locator('.entry-ticket')).toContainText('Tuesday Smashers')
    await expect(page.locator('.entry-ticket')).toContainText('1 player so far')
    await expect(page.locator('.entry-ticket')).not.toContainText('Secret court')
    await expect(page.getByText(/Indi wants in/)).toBeVisible()
    await page.getByRole('button', { name: 'Send the invite' }).click()
    await expect(popup).toContainText('Your private link goes here')
    await expect(popup).not.toContainText('#join/')
    await popup.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: /Cancel the invite/ }).click()
    await popup.getByRole('button', { name: 'Keep the invite' }).click()
    await page.getByRole('button', { name: /Cancel the invite/ }).click()
    await popup.getByRole('button', { name: 'Cancel it and turn Indi away' }).click()
    await expect(page.getByRole('button', { name: 'Make an invite' })).toBeVisible()
    await expect(page.getByText(/Indi wants in/)).toHaveCount(0)
  } finally {
    await guest.close()
  }
})

test('a closed request loses its ticket and never says a player was removed', async ({
  page,
  browser,
}) => {
  const organiser = await browser.newContext()
  try {
    const { group, token } = await invite(organiser)
    await send(page.context(), { op: 'join', group, token, name: 'Ruby' })
    await page.goto('/#s/' + group + '/start')
    await expect(page.getByRole('heading', { name: 'Nearly in.' })).toBeVisible()
    const r = await organiser.request.get('/api/riot?group=' + group)
    const pending = ((await r.json()) as Reply).board!.pending[0]
    await send(organiser, { op: 'decide', group, accept: false, id: pending.id })
    await expect(page.getByRole('heading', { name: 'That request’s closed.' })).toBeVisible({
      timeout: 12000,
    })
    await expect(page.getByText(/Jules/).first()).toBeVisible()
    await expect(page.locator('.big-code')).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText('Secret court')
    await page.getByRole('link', { name: 'Open the invite again' }).click()
    await expect(page.getByRole('heading', { name: 'Got a link?' })).toBeVisible()
    await expect(page.getByRole('textbox')).toHaveValue('')
  } finally {
    await organiser.close()
  }
})

async function admit(
  host: BrowserContext,
  { group, token }: Awaited<ReturnType<typeof invite>>,
  name: string,
) {
  const friend = await host.browser()!.newContext()
  try {
    await send(friend, { op: 'join', group, token, name, courtName: name })
    const current = (await (await host.request.get(origin + '/api/riot?group=' + group)).json()) as Reply
    await send(host, { op: 'decide', group, id: current.board!.pending[0].id, accept: true })
  } finally {
    await friend.close()
  }
}

test('the last place can go while a guest is entering their name', async ({ page, browser }) => {
  const host = await browser.newContext()
  try {
    const invitation = await invite(host, 4)
    const { group, link } = invitation
    for (const name of ['Liv', 'Rae']) await admit(host, invitation, name)
    await page.goto(link)
    const player = page.getByLabel('Your name', { exact: true })
    await player.fill('Juno Rivers')
    await picture(page, 'before-last-place')
    await admit(host, invitation, 'Max')
    await page.getByRole('button', { name: 'Ask to join' }).click()
    const current = async () =>
      ((await (await host.request.get(origin + '/api/riot?group=' + group)).json()) as Reply).board!
    if (test.info().config.metadata.edition === 'cloud') {
      await expect(page.getByText('You’ve got a check number for that')).toBeVisible()
      expect((await current()).pending).toHaveLength(1)
      await picture(page, 'still-accepting')
      return
    }
    await expect(page.getByRole('heading', { name: 'No room at the court.' })).toBeFocused()
    await expect(player).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Tell the organiser' })).toBeVisible()
    const full = await current()
    expect(full.pending).toHaveLength(0)
    await picture(page, 'last-place-taken')
    await send(host, {
      op: 'action',
      group,
      revision: full.revision,
      action: { type: 'retire', player: full.group.players.find((p) => p.name === 'Max')!.id },
    })
    await page.reload()
    await expect(player).toBeVisible()
    await picture(page, 'room-again')
  } finally {
    await host.close()
  }
})

test('a full invitation explains the limit before typing and shares only a request', async ({
  page,
  browser,
}) => {
  const host = await browser.newContext()
  try {
    const invitation = await invite(host, 4)
    const { link } = invitation
    for (const name of ['Liv', 'Rae', 'Max']) await admit(host, invitation, name)
    await sandboxClipboard(page)
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }),
    )
    await page.goto(link)
    await expect(page.locator('.door-story')).toBeVisible()
    await picture(page, 'full-invite')
    const form = page.locator('input[autocomplete=name]')
    if (test.info().config.metadata.edition === 'cloud') {
      // There is no hosted squad capacity. Four people must not block another.
      await expect(form).toBeVisible()
      return
    }
    await expect(page.getByRole('heading', { name: 'No room at the court.' })).toBeVisible()
    await expect(form).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Ask to join' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Tell the organiser' }).click()
    expect(await clipboard(page)).toBe(
      'I tried to join Tuesday Smashers, but the squad is full. Could you make room for me?',
    )
    await page.reload()
    await page.getByRole('link', { name: /Played here before/ }).click()
    await expect(page.getByRole('heading', { name: 'Then don’t join twice.' })).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('heading', { name: 'No room at the court.' })).toBeVisible()
  } finally {
    await host.close()
  }
})

test('that’s me leads to recovery and Back restores the invitation names', async ({ page, browser }) => {
  const host = await browser.newContext()
  try {
    const { link, token } = await invite(host)
    await page.goto(link)
    const name = page.locator('input[autocomplete=name]')
    const court = page.getByRole('textbox', { name: 'Court name' })
    await name.fill('Jules')
    await court.fill('July')
    await page.getByRole('button', { name: 'Ask to join' }).click()
    const mine = page.getByRole('button', { name: 'That’s me', exact: true })
    await expect(mine).toBeVisible()
    await picture(page, 'duplicate')
    await mine.focus()
    await page.keyboard.press('Enter')
    const recovery = page.getByRole('heading', { name: 'Then don’t join twice.' })
    await expect(page.locator('main, .door-flow').first()).toBeVisible()
    await picture(page, 'returning')
    await expect(recovery).toBeVisible()
    await expect(page.locator('.checked-before .checked-choices > *')).toHaveCount(3)
    expect(new URL(page.url()).hash === '#returning').toBeTruthy()
    expect(
      await page.evaluate(
        (secret) => JSON.stringify([history.state, localStorage, sessionStorage]).includes(secret),
        token,
      ),
    ).toBe(false)
    await page.goBack()
    await expect(name).toHaveValue('Jules')
    await expect(court).toHaveValue('July')
    expect(new URL(page.url()).hash === link.slice(1)).toBeTruthy()
    await page.goForward()
    await expect(recovery).toBeVisible()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(name).toHaveValue('Jules')
    await expect(court).toHaveValue('July')
    await picture(page, 'back')
  } finally {
    await host.close()
  }
})

for (const width of [390, 820, 1440]) {
  test('invitation actions own their sheet inset at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 820 ? 1180 : width === 390 ? 844 : 900 })
    await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const { group } = await invite(page.context())
    await page.goto('/#s/' + group + '/invite')
    const sheet = page.locator('dialog.night-sheet[open]')
    await page
      .getByRole('button', { name: /Swap it for a new link/ })
      .first()
      .click()
    await sheetInset(page, 'replace')
    await expect(sheet.getByRole('button', { name: 'Keep this one' })).toBeFocused()
    await sheet.getByRole('button', { name: 'Stop the old link' }).click()
    await expect(sheet).toHaveCount(0)
    await page.getByRole('button', { name: 'Send the invite', exact: true }).click()
    await sheetInset(page, 'send')
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)
    await page.getByRole('button', { name: /Cancel the invite/ }).click()
    await sheetInset(page, 'cancel')
    await sheet.getByRole('button', { name: 'Keep the invite' }).click()
    await expect(sheet).toHaveCount(0)
  })
}
for (const width of [320, 390]) {
  test(
    'the next admission stays tappable through the confirmation at ' + width,
    async ({ page, browser }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 844 })
      const first = await browser.newContext(),
        second = await browser.newContext()
      try {
        const { group, token } = await invite(page.context())
        for (const [ctx, name] of [
          [first, 'Finn'],
          [second, 'Indi'],
        ] as const)
          await send(ctx, { op: 'join', group, token, name })
        await page.goto('/#s/' + group + '/requests')
        const waiting = page.getByTestId('join-request')
        await expect(waiting).toHaveCount(2)
        await page.getByRole('button', { name: 'Let Finn in' }).click()
        await expect(waiting).toHaveCount(1)
        const next = page.getByRole('button', { name: 'Let Indi in', exact: true })
        const toast = page.locator('.one-message .toast')
        await expect(toast).toContainText('Finn is in')
        await next.scrollIntoViewIfNeeded()
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        )
        await picture(page, 'next-admission-' + width)
        const hit = await next.evaluate((node) => {
          const box = node.getBoundingClientRect(),
            popup = document.querySelector('.one-message .toast')!.getBoundingClientRect()
          const blocked = [0.15, 0.5, 0.85].some(
            (f) =>
              !node.contains(
                document.elementFromPoint(box.left + box.width * f, box.top + box.height / 2),
              ),
          )
          return {
            blocked,
            overlap: Math.max(0, Math.min(popup.bottom, box.bottom) - Math.max(popup.top, box.top)),
          }
        })
        console.log('Admission', width, hit)
        expect.soft(hit).toEqual({ blocked: false, overlap: 0 })
        await expect(toast).toBeVisible()
        await next.click({ timeout: 1200 })
        await expect(waiting).toHaveCount(0)
        await expect(toast).toContainText('Indi is in')
      } finally {
        await first.close()
        await second.close()
      }
    },
  )

  test(
    'identity, photo and decisions stay clear of admission feedback at ' + width,
    async ({ page, browser, browserName }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 844 })
      // A Mac can reserve plain Tab for text fields. Determine the button
      // gesture on native controls before the app or its handlers exist.
      let tab = 'Tab'
      if (browserName === 'webkit' && process.platform === 'darwin') {
        await page.setContent('<button>First</button><button>Next</button><input>')
        const start = page.getByRole('button', { name: 'First' })
        const next = page.getByRole('button', { name: 'Next' })
        await start.focus()
        await expect(start).toBeFocused()
        await page.keyboard.press(tab)
        if (!(await next.evaluate((el) => el === document.activeElement))) {
          await expect(page.getByRole('textbox')).toBeFocused()
          tab = 'Alt+Tab'
          await start.focus()
          await page.keyboard.press(tab)
        }
        await expect(next).toBeFocused()
      }
      const first = await browser.newContext(),
        second = await browser.newContext()
      try {
        const { group, token } = await invite(page.context())
        await send(first, { op: 'join', group, token, name: 'Nora' })
        await send(second, { op: 'join', group, token, name: 'Tara' })
        await page.goto('/#s/' + group + '/requests')
        const card = page.getByTestId('join-request')
        await expect(card).toHaveCount(2)
        await page.getByRole('button', { name: 'Let Nora in' }).click()
        await expect(card).toHaveCount(1)
        const notice = page.locator('.one-message .toast')
        await expect(notice).toHaveAccessibleName(/Nora is in.*Close/)
        const admit = card.getByRole('button', { name: 'Let Tara in', exact: true })
        const identity = card.locator('.gate-row').first(),
          photo = card.locator('.gate-row').last()
        await expect(identity).toContainText('Not sure')
        await expect(photo).toContainText('Give them a photo')
        await admit.scrollIntoViewIfNeeded()

        async function controls(phase: string) {
          const { rows, expiryLines, tabs, scroll } = await card.evaluate(async (element) => {
            await new Promise<void>((done) =>
              requestAnimationFrame(() => requestAnimationFrame(() => done())),
            )
            const popup = document.querySelector('.one-message .toast')?.getBoundingClientRect()
            const buttons = element.querySelectorAll<HTMLButtonElement>(
              '.gate-row, .gate-actions button',
            )
            const lead = document.querySelector('.gate-story .night-lead')!
            const words = document.createRange()
            words.selectNodeContents(lead)
            const tabs = document.querySelector('.club-header .tab-bar')!.getBoundingClientRect().top
            const rows = Array.from(buttons, (button) => {
              const { left, top, width, height, right, bottom } = button.getBoundingClientRect()
              const overlap =
                popup && popup.left < right && popup.right > left
                  ? Math.max(0, Math.min(popup.bottom, bottom) - Math.max(popup.top, top))
                  : 0
              const hit = (fraction: number) =>
                button.contains(document.elementFromPoint(left + width / 2, top + height * fraction))
              return {
                top,
                left,
                right,
                bottom,
                overlap,
                enabled: !button.disabled,
                centre: hit(0.5),
                clear: hit(0.1) && hit(0.9),
              }
            })
            return { rows, expiryLines: words.getClientRects().length, tabs, scroll: scrollY }
          })
          console.log('Admission controls', width, phase, { expiryLines, tabs, scroll, rows })
          expect(rows).toHaveLength(4)
          await picture(page, 'gate-options-' + phase + '-' + width)
          for (const row of rows)
            expect.soft(row).toMatchObject({ enabled: true, centre: true, overlap: 0 })
          // A taller expiry can push the second decision down behind the tabs.
          for (const action of rows.slice(2)) {
            expect.soft(action.clear).toBe(true)
            expect.soft(action.bottom).toBeLessThanOrEqual(tabs)
          }
          if (width === 390) expect.soft(rows[2].right).toBeLessThan(rows[3].left)
          return rows
        }

        await controls('active')
        await identity.focus()
        await expect(identity).toBeFocused()
        await page.keyboard.press(tab)
        await expect(photo).toBeFocused()
        await controls('focused')
        // The next approval can appear under the old click. Compare dismissal
        // with the pointer clear both times, then exercise the hover lift itself.
        const canHover = await page.evaluate(() => matchMedia('(hover: hover)').matches)
        async function pointer(overApproval: boolean) {
          if (!canHover) return
          if (overApproval) await admit.hover()
          else await page.mouse.move(0, 0)
          await card.locator('.gate-actions button').evaluateAll(async (buttons) => {
            await new Promise<void>((done) => requestAnimationFrame(() => done()))
            const motion = buttons
              .flatMap((button) => button.getAnimations())
              .filter((a) => 'transitionProperty' in a && a.transitionProperty === 'transform')
            await Promise.allSettled(motion.map((a) => a.finished))
          })
        }
        // Bring the lower edge clear of the navigation before checking the full controls.
        await card.evaluate((element) =>
          element.scrollIntoView({ block: 'center', behavior: 'instant' }),
        )
        await pointer(false)
        const before = await controls('centred')
        expect(before.every((row) => row.clear)).toBe(true)
        await photo.click({ trial: true, timeout: 1200 })
        await notice.click({ timeout: 1200 })
        await expect(notice).toHaveCount(0)
        await pointer(false)
        const after = await controls('dismissed')
        expect(after).toEqual(before)
        if (canHover) {
          await pointer(true)
          const hovered = await controls('hovered')
          expect(hovered.every((row) => row.clear)).toBe(true)
          expect(hovered[2].top).toBe(after[2].top - 2)
        }

        await identity.click()
        const dialog = page.getByRole('dialog')
        await expect(dialog).toContainText('Is it really Tara?')
        await page.keyboard.press('Escape')
        await expect(dialog).toHaveCount(0)
        await photo.click()
        await expect(card.locator('.photo-choice input[type=file]')).toBeEnabled()
        await photo.click()
        await expect(card.locator('.photo-choice')).toHaveCount(0)
        await admit.click()
        await expect(card).toHaveCount(0)
        await expect(notice).toContainText('Tara is in')
      } finally {
        await first.close()
        await second.close()
      }
    },
  )
}

test('gate decisions stack and stay tappable with a wrapped expiry and long labels', async ({
  browser,
  page,
}) => {
  const guest = await browser.newContext()
  try {
    const { group, token } = await invite(page.context())
    await send(guest, { op: 'join', group, token, name: 'Louise Beaumont', courtName: 'Louise' })
    await page.goto('/?lang=fr#s/' + group + '/requests')
    const actions = page.getByTestId('join-request').locator('.gate-actions')
    const accept = actions.getByRole('button', { name: 'Accepter Louise' })
    const refuse = actions.getByRole('button', { name: 'Ce n’est pas la bonne personne' })
    await expect(accept).toBeEnabled()
    await expect(refuse).toBeEnabled()
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 844 })
      for (const size of [100, 200]) {
        await page.evaluate((size) => {
          document.documentElement.style.setProperty('font-size', size + '%', 'important')
        }, size)
        const { lines, buttons } = await actions.evaluate(async (element) => {
          await document.fonts.ready
          element.scrollIntoView({ block: 'center', behavior: 'instant' })
          await new Promise<void>((done) => requestAnimationFrame(() => done()))
          const words = document.createRange()
          words.selectNodeContents(document.querySelector('.gate-story .night-lead')!)
          const buttons = Array.from(element.querySelectorAll('button'), (button) => {
            const r = button.getBoundingClientRect()
            const hit = [0.1, 0.5, 0.9].every((f) =>
              button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + f * r.height)),
            )
            return {
              top: r.top,
              bottom: r.bottom,
              hit,
              fits: r.left >= 0 && r.right <= innerWidth && button.scrollWidth <= button.clientWidth + 1,
            }
          })
          return { lines: words.getClientRects().length, buttons }
        })
        console.log('Wrapped gate', width, size, lines, buttons)
        if (size === 200) expect(lines).toBeGreaterThan(1)
        expect(buttons).toHaveLength(2)
        expect(buttons[0].bottom).toBeLessThan(buttons[1].top)
        for (const button of buttons) {
          expect(button).toMatchObject({ hit: true, fits: true })
          expect(button.bottom - button.top).toBeGreaterThanOrEqual(44)
        }
        await picture(page, 'gate-wrapped-' + width + '-' + size)
        const question = page.getByTestId('join-request').locator('.gate-row strong').first()
        const count = await lineCounts(question, ['Louise ?'])
        expect.soft(count, 'French question at ' + width + ' / ' + size).toEqual([1])
      }
    }
    await refuse.click()
    await expect(page.getByRole('dialog')).toContainText('Refuser Louise')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await accept.click()
    await expect(actions).toHaveCount(0)
  } finally {
    await guest.close()
  }
})

test('Let in approves directly on the first Home and private checks remain optional', async ({
  browser,
  page,
}) => {
  const guest = await browser.newContext()
  try {
    const { group, token } = await invite(page.context())
    await send(guest, { op: 'join', group, token, name: 'Jay Mercer', courtName: 'Jay' })
    await page.goto('/#s/' + group)
    await page.getByRole('button', { name: /Shout .Jules./ }).click()
    const action = page.getByRole('button', { name: 'Let Jay Mercer in', exact: true })
    await expect(action).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.confirm-code')).toHaveCount(0)
    await picture(page, 'home-approval')
    await action.click()
    await picture(page, 'after-approval')
    const approved = async () =>
      ((await (await guest.request.get(origin + '/api/riot?group=' + group)).json()) as Reply).board?.me
    await expect.poll(approved, { timeout: 2600 }).toBeTruthy()
    await expect(page).not.toHaveURL(/\/requests$/)
    await expect(action).toHaveCount(0)
    await picture(page, 'joined')
  } finally {
    await guest.close()
  }
})

test('Requests, Inbox and Alerts each have one headline with centred request coins and inset notices', async ({
  browser,
  page,
}) => {
  const guest = await browser.newContext()
  try {
    const { group, token } = await invite(page.context())
    await send(guest, { op: 'join', group, token, name: 'Bea Stone', courtName: 'Bea' })
    for (const { width, height } of [
      { width: 390, height: 844 },
      { width: 820, height: 1180 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize({ width, height })
      for (const route of ['requests', 'inbox', 'alerts']) {
        await page.goto('/#s/' + group + '/' + route)
        const label = page.locator('.page-title h1')
        const title = page.locator('.gate-story h1,.mail-feed .night-title,.signal-intro h2').first()
        await expect(title).toBeVisible()
        const sizes = await Promise.all(
          [label, title].map((node) => node.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))),
        )
        console.log(route, width, sizes)
        expect.soft(sizes[0]).toBeLessThanOrEqual(20)
        expect.soft(sizes[1]).toBeGreaterThan(24)
        await picture(page, route + '-' + width)
        if (route === 'requests') {
          const nav = page.locator('.tab-bar [data-key="5"]:visible').first()
          expect.soft(await nav.getAttribute('aria-current')).toBe('page')
          expect.soft(await page.locator('.gate-hero').innerText()).not.toContain('Expires')
          if (width === 390) {
            const primary = page.getByRole('button', { name: 'Let Bea in', exact: true })
            const clearance = await primary.evaluate((el) => {
              const bar = Array.from(document.querySelectorAll('.tab-bar')).find(
                (n) => n.getBoundingClientRect().top > 0 && n.clientHeight,
              )
              return (
                (bar?.getBoundingClientRect().top ?? innerHeight) - el.getBoundingClientRect().bottom
              )
            })
            console.log('approval clearance', clearance)
            expect.soft(clearance).toBeGreaterThanOrEqual(0)
          }
        }
        if (route === 'alerts') continue
        const coin = page.locator('.gate-person .avatar').first()
        await expect(coin).toHaveText('B')
        const offset = await coin.evaluate((el) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          const ink = range.getBoundingClientRect()
          const box = el.getBoundingClientRect()
          return [
            Math.abs(ink.x + ink.width / 2 - box.x - box.width / 2),
            Math.abs(ink.y + ink.height / 2 - box.y - box.height / 2),
          ]
        })
        console.log('coin', route, width, offset)
        expect.soft(Math.max(...offset)).toBeLessThanOrEqual(3)
      }
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#s/' + group + '/inbox')
    await page.getByRole('button', { name: 'Let Bea in', exact: true }).click()
    await expect(page.locator('.gate-person')).toHaveCount(0)
    const rows = page.locator('.settings-box > .mail-info')
    await expect(rows.first()).toBeVisible()
    await picture(page, 'squad-notices')
    const insets = await rows.evaluateAll((nodes) =>
      nodes.map((el) => {
        const frame = el.parentElement!.getBoundingClientRect()
        const icon = el.querySelector('svg')!.getBoundingClientRect()
        return icon.left - frame.left
      }),
    )
    console.log('Inbox icon insets', insets)
    expect.soft(Math.min(...insets)).toBeGreaterThanOrEqual(16)
  } finally {
    await guest.close()
  }
})

it('Portrait entry uses the full court above the form from 700 through 1079 pixels', async ({
  page,
  browser,
}) => {
  const host = await browser.newContext()
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const { link, group } = await invite(host)
    const widths = [700, 820, 1079]
    const entry = async (stage: string, form = true) => {
      for (const width of widths) {
        await page.setViewportSize({ width, height: Math.max(width + 150, 1180) })
        await page.evaluate(() => document.fonts.ready)
        const story = page.locator('.door-flow > .door-story').first()
        await expect(story).toBeVisible()
        const court = page.locator('.door-flow > .door-court').first()
        await expect(court).toBeVisible()
        await picture(page, stage + '-' + width)
        const a = (await story.boundingBox())!,
          b = (await court.boundingBox())!
        expect.soft(a.width, stage).toBeGreaterThan(width * 0.87)
        expect.soft(b.width, stage).toBeGreaterThan(width * 0.86)
        expect.soft(b.y, stage).toBeGreaterThanOrEqual(a.y + a.height - 1)
        if (form) {
          const formBox = (await page.locator('.door-flow .door-form').first().boundingBox())!
          expect.soft(formBox.y, stage).toBeGreaterThanOrEqual(b.y + b.height - 1)
          expect.soft(formBox.width, stage).toBeGreaterThan(width * 0.85)
        }
        expect
          .soft(await page.evaluate(() => document.documentElement.scrollWidth))
          .toBeLessThanOrEqual(width)
      }
    }
    await page.setViewportSize({ width: 820, height: 1180 })
    await page.goto(link)
    await page.locator('input[autocomplete=name]').fill('Sky')
    await entry('invite')
    await page.getByRole('button', { name: 'Ask to join', exact: true }).click()
    await expect(page.getByText('You’ve got a check number for that')).toBeVisible()
    await entry('waiting')
    await page.getByText('Make your coin while you wait').click()
    await expect(page.locator('.waiting-coin')).toBeVisible()
    await page.setViewportSize({ width: 820, height: 1180 })
    await picture(page, 'coin')
    const coin = (await page.locator('.waiting-coin').boundingBox())!
    const profile = (await page.locator('.waiting-profile').boundingBox())!
    expect.soft(coin.width).toBeGreaterThan(730)
    expect.soft(profile.y).toBeGreaterThanOrEqual(coin.y + coin.height - 1)
    await page.getByRole('button', { name: 'That’s me' }).click()
    await expect(page.getByText('You’ve got a check number for that')).toBeVisible()
    const current = (await (await host.request.get(origin + '/api/riot?group=' + group)).json()) as Reply
    await send(host, { op: 'decide', group, accept: true, id: current.board!.pending[0].id })
    await expect(page.locator('.gate-arrival')).toBeVisible({ timeout: 12000 })
    await entry('arrival', false)
  } finally {
    await host.close()
  }
})

it('The waiting page stays visible until the coin lands and spreads its colour', async ({
  page,
  browser,
}) => {
  const host = await browser.newContext()
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    // Make the signed-in code arrive late. The old page should keep painting.
    await page.route('**/assets/Club-*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 420))
      await route.continue()
    })
    const { group, link } = await invite(host)
    await page.goto(link)
    await page.locator('input[autocomplete=name]').fill('Sky')
    const preview = page.locator('.door-court .avatar').filter({ hasText: /^S$/ }).first()
    await expect(preview).toBeVisible()
    await picture(page, 'guest-preview')
    const colour = await preview.evaluate((el) => getComputedStyle(el).backgroundColor)
    await page.getByRole('button', { name: 'Ask to join', exact: true }).click()
    await expect(page.getByText('You’ve got a check number for that')).toBeVisible()
    const current = (await (await host.request.get(origin + '/api/riot?group=' + group)).json()) as Reply
    await picture(page, 'before-approval')
    const frames = page.evaluate(async () => {
      const started = performance.now()
      let loaders = 0,
        faded = 0,
        different = 0,
        radii = 0,
        duration = 0,
        lift = 0,
        across = 0
      let error: number | undefined
      let gate: { x: number; y: number } | undefined
      let prior = ''
      const seen = new Set<string>()
      while (performance.now() - started < 14000) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        if (document.querySelector('.app-loader')) loaders++
        const flow = document.querySelector<HTMLElement>('.gate-arrival .door-flow')
        const root = flow?.closest<HTMLElement>('.gate-arrival')
        const coin = flow?.querySelector<HTMLButtonElement>('.arrival-you')
        if (!root || !coin || !flow) continue
        const stage = flow.dataset.stage!
        seen.add(stage)
        if (Number(getComputedStyle(coin).opacity) < 0.99) faded++
        if (stage === '3') break
        const rect = coin.getBoundingClientRect()
        if (stage === '0' || stage === '1') {
          // Measure the actual coin relative to the court, independently of the headline.
          const court = coin.closest('.court-scene')!.getBoundingClientRect()
          const x = rect.left + rect.width / 2 - court.left
          const y = rect.top + rect.height / 2 - court.top
          if (stage === '0') gate = { x, y }
          else if (gate) {
            lift = Math.max(lift, (gate.y - y) / court.width)
            across = Math.max(across, (x - gate.x) / court.width)
          }
        }
        if (stage !== '2') continue
        const layer = getComputedStyle(root, '::after')
        if (layer.content === 'none') continue
        const sky = getComputedStyle(root).backgroundColor
        if (layer.backgroundColor !== sky) different++
        const clip = layer.clipPath
        if (clip.startsWith('circle') && clip !== prior) radii++
        prior = clip
        duration = parseFloat(layer.animationDuration)
        const [x, y] = layer.getPropertyValue('--splash-origin').split(' ').map(parseFloat)
        const page = root.getBoundingClientRect()
        error = Math.max(
          error ?? 0,
          Math.hypot(x + page.x - rect.x - rect.width / 2, y + page.y - rect.y - rect.height / 2),
        )
      }
      return {
        loaders,
        faded,
        different,
        radii,
        duration,
        error: error ?? Infinity,
        lift,
        across,
        seen: [...seen],
      }
    })
    await send(host, { op: 'decide', group, accept: true, id: current.board!.pending[0].id })
    const observed = await frames
    console.log('approval frames', observed)
    await expect(page.locator('.gate-arrival h1')).toHaveText('You’re in, Sky.')
    await expect(page.locator('.gate-arrival h1')).toBeFocused()
    await picture(page, 'after-landing')
    expect
      .soft(
        await page
          .locator('.arrival-you .avatar')
          .evaluate((el) => getComputedStyle(el).backgroundColor),
      )
      .toBe(colour)
    expect.soft(observed.seen).toEqual(['0', '1', '2', '3'])
    expect.soft(observed.loaders).toBe(0)
    expect.soft(observed.faded).toBe(0)
    expect.soft(observed.different).toBeGreaterThan(4)
    expect.soft(observed.radii).toBeGreaterThan(4)
    expect.soft(observed.duration).toBeCloseTo(0.65, 2)
    expect.soft(observed.lift).toBeGreaterThan(0.2)
    expect.soft(observed.across).toBeGreaterThan(0.15)
    expect.soft(observed.error).toBeLessThan(2)
  } finally {
    await host.close()
  }
})

it('A broken invitation names an incomplete link and offers a fresh paste', async ({ page }) => {
  await sandboxClipboard(page)
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }),
  )
  await page.goto('/#join/part')
  await expect(page.getByRole('heading').first()).toBeVisible()
  await picture(page, 'broken-invite')
  await expect(page.getByRole('heading', { name: 'This link looks incomplete.' })).toBeFocused()
  await expect(page.locator('body')).not.toContainText(/48 hours|run out/)
  await page.getByRole('button', { name: 'Ask for a new link' }).click()
  expect(await clipboard(page)).toBe(
    'My Padel Riot invite no longer works. Can you send me a fresh one?',
  )
  await page.getByRole('link', { name: 'I’ve got another link' }).click()
  await expect(page.getByRole('heading', { name: 'Got a link?' })).toBeVisible()
})

it('A past invitation offers another link without naming the squad', async ({ page }) => {
  const { make } = await import('../test/host')
  const host = make()
  try {
    const { group, token } = await host.squad(2)
    const friend = host.client()
    host.advance(49 * 3600000)
    await page.route('**/api/riot**', async (route) => {
      const req = route.request()
      const action = req.method() === 'POST' ? req.postDataJSON() : undefined
      const status = action?.op === 'previewInvite' ? 400 : 200
      await route.fulfill({ status, json: await friend.hit(action, new URL(req.url()).search, status) })
    })
    await page.goto('/#join/' + group + '/' + token)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await picture(page, 'past-invite')
    await expect(page.getByRole('heading', { name: 'This invite’s finished.' })).toBeFocused()
    await expect(page.locator('.door-story')).toContainText('48 hours')
    await expect(page.locator('input[autocomplete=name]')).toHaveCount(0)
    const front = page.getByRole('link', { name: 'Go to the front page' })
    await expect(front).toHaveAttribute('href', '#top')
    // Only the self-hosted front page is local. The hosted suite intercepts
    // its website redirect in a separate check.
    if (test.info().config.metadata.edition !== 'cloud') {
      await front.click()
      await expect(page).toHaveURL(/#top$/)
    }
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    host.db.close()
  }
})
