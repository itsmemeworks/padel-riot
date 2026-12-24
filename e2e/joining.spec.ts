import { it } from './intercepted'
import { expect, test, type Page, type BrowserContext } from '@playwright/test'
import type { Reply } from '../shared/protocol.js'

async function send(ctx: BrowserContext, body: object) {
  const base = test.info().project.use.baseURL!
  const r = await ctx.request.post(base + '/api/riot', {
    data: body,
    headers: { 'X-Riot': '1', origin: base },
  })
  const json = (await r.json()) as Reply
  expect(r.ok(), json.error).toBe(true)
  return json
}
async function invite(ctx: BrowserContext) {
  const group = (
    await send(ctx, {
      op: 'create',
      data: {
        name: 'Tuesday Smashers',
        admin: 'Jules',
        settings: { capacity: 6, chat: true, history: false, photos: true, venue: 'Secret court' },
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

test('invite survives reload, a taken nickname gets help in view and a waiting friend skips the form', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const host = await browser.newContext()
  try {
    const { link, token } = await invite(host)
    await page.goto(link)
    await expect(
      page.getByRole('heading', { name: /Jules wants you in Tuesday Smashers/ }),
    ).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Secret court')
    expect(page.url()).toContain(token)
    await page.reload()
    const input = page.locator('input[autocomplete=nickname]')
    await expect(input).toBeVisible()
    const submit = page.getByRole('button', { name: 'Join Tuesday Smashers', exact: true })
    await expect(submit).toBeInViewport({ ratio: 1 })
    await expect(page.getByText('Jules gives the final nod.', { exact: true })).toBeVisible()
    await input.fill('Jules')
    await submit.click()
    await notice(page, /Try another nickname or ask the organiser to check requests/)
    await expect(page.getByRole('alert')).toBeFocused()
    expect(page.url()).toContain(token)
    await input.fill('Sky')
    await submit.click()
    await expect(page.getByText('Show my code')).toBeVisible()
    await expect(page.locator('.big-code')).toBeHidden()
    expect(page.url()).not.toContain(token)
    await page.goto(link)
    await notice(page, /Your request’s in\. No second serve needed/)
    await expect(input).toHaveCount(0)
    await expect(page.getByText('Show my code')).toBeVisible()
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
    const { link } = await invite(host)
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'userAgent', { value: 'iPhone Safari' }),
    )
    await page.goto(link)
    await page.locator('input[autocomplete=nickname]').fill('Sky')
    await page.getByRole('button', { name: 'Join Tuesday Smashers', exact: true }).click()
    await expect(page.getByText('Show my code')).toBeVisible()
    await expect(page.locator('.waiting-alert')).toContainText('Keep this link', { timeout: 2000 })
    await expect(page.locator('.waiting-alert')).toContainText('Add to Home Screen')
  } finally {
    await host.close()
  }
})

test('a returning member goes straight to their squad without flashing the form', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { link, token, group } = await invite(page.context())
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('input[autocomplete=nickname]'))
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
    await notice(page, /This invitation has expired or been revoked. Ask for a new link./)
    await expect(page.getByRole('alert')).toBeFocused()
    await expect(page.locator('body')).not.toContainText(/Jules|Tuesday Smashers|Secret court/)
    await expect(page.locator('input[autocomplete=nickname]')).toHaveCount(0)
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
  const portraits = page.locator('.join-faces img')
  await expect(portraits).toHaveCount(5)
  const toggle = page.getByRole('button', { name: 'Player photos' })
  await expect(toggle).toHaveText('+11')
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
  await expect(portraits).toHaveCount(5)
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
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }),
    )
    await page.goto('/#s/' + group + '/admin')
    const btn = (name: string) => page.getByRole('button', { name, exact: true })
    const approve = btn('Approve')
    await expect(approve).toBeInViewport({ ratio: 1 })
    await expect(btn('Invite')).toBeInViewport({ ratio: 1 })
    await approve.click()
    await expect(btn('Reconnect Zoe')).toBeVisible()
    const headings = await page.getByRole('heading').allTextContents()
    const position = (name: string) => headings.findIndex((label) => label.trim() === name)
    expect(position('Manage members')).toBeGreaterThanOrEqual(0)
    expect(position('Manage members')).toBeLessThan(position('Squad settings'))
    expect(position('Hosting')).toBeGreaterThan(position('Squad settings'))
    expect(position('Squad storage')).toBeGreaterThan(position('Hosting'))
    await btn('Reconnect Zoe').click()
    await btn('Create private link').click()
    await btn('Copy link').click()
    const link = await page.getByLabel('Text to share').inputValue()
    expect(
      link.startsWith(baseURL + '/#recover/' + group + '/') ||
        link.startsWith(baseURL + '/open#recover/' + group + '/'),
    ).toEqual(true)
    const fresh = await spare.newPage()
    await fresh.goto(link)
    await expect(fresh.getByRole('heading', { name: 'Recover access' })).toBeVisible()
    await fresh.locator('form button.primary').first().click()
    await expect(
      fresh.getByRole('heading', { name: 'Save your private link.', exact: true }),
    ).toBeVisible()
    await expect(fresh.getByText('Personal recovery link', { exact: true })).toBeVisible()
    await expect.poll(async () => (await old.request.get('/api/riot?group=' + group)).status()).toBe(403)
    await expect(btn('Reconnect Zoe')).toBeVisible()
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
    const card = page.getByTestId('join-request').filter({ hasText: 'Zoe wants in' })
    await expect(card).toBeVisible()
    await expect(page.locator('.confirm-code:visible')).toHaveCount(0)
    await card.getByRole('button', { name: 'Approve', exact: true }).click()
    await expect(card).toHaveCount(0)
    const current = async (ctx: BrowserContext) =>
      (await (await ctx.request.get('/api/riot?group=' + group)).json()) as Reply
    expect((await current(guest)).board?.group.players.some((p) => p.name === 'Zoe')).toBe(true)
    const second = page.getByTestId('join-request').filter({ hasText: 'Ali wants in' })
    await second.getByText('Not sure it’s them?').click()
    const code = (await current(later)).waiting!.code
    await expect(second.locator('.confirm-code')).toHaveText(code)
    await second.getByRole('button', { name: 'Decline' }).click()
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
    await page.getByLabel('What do they call you?').fill('Zoe')
    await page.getByRole('button', { name: 'Join Tuesday Smashers' }).click()
    await expect(page.getByText('One nod from Jules and you’re in Tuesday Smashers.')).toBeVisible()
    const entry = page.locator('main.entry')
    const light = await entry.evaluate((el) => el.classList.contains('day'))
    for (const day of [false, true]) {
      await entry.evaluate((el, value) => el.classList.toggle('day', value), day)
      const text = await entry.locator('h1').evaluate((el) => getComputedStyle(el).color)
      const names = entry.locator('.waiting-for b')
      await expect(names).toHaveCount(2)
      for (const name of await names.all())
        await expect(name).toHaveCSS('color', text, { timeout: 1500 })
    }
    await entry.evaluate((el, value) => el.classList.toggle('day', value), light)
    await expect(page.locator('body')).not.toContainText('Secret court')
    await page.getByLabel('Catchphrase').fill('Vamos')
    await page.getByRole('button', { name: 'Save profile' }).click()
    await expect(page.getByText('Profile saved', { exact: true })).toBeVisible()
    await page.reload()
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
