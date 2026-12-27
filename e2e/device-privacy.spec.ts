import { expect, test, request, type Page } from '@playwright/test'
import { picture } from './readability'
import { it } from './intercepted'
import { fits, players } from './match-players'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const noKey = async (page: Page) =>
  expect(
    await page.evaluate(
      () =>
        !/#(?:device|recover)\/|[\w_-]{43}\b/.test(document.body.innerText) &&
        !Array.from(
          document.querySelectorAll<HTMLAnchorElement | HTMLInputElement | HTMLTextAreaElement>(
            'a,input,textarea',
          ),
        ).some((n) => /#(?:device|recover)\//.test(n instanceof HTMLAnchorElement ? n.href : n.value)),
    ),
  ).toBe(true)

test('Link your own device privately, revoke that one only and reopen the list', async ({
  browser,
  page,
}) => {
  const h = await players(browser, page, 1)
  const other = await browser.newPage({ locale: 'en-GB' })
  try {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (v: string) => {
            Object.assign(window, { copied: v })
            return Promise.resolve()
          },
        },
      }),
    )
    await h.via(0, 'account/devices')
    await expect(page.getByRole('heading', { name: 'Where you’re signed in' })).toBeVisible()
    await button(page, 'Add another device').click()
    await button(page, 'Make a private link').click()
    await expect(page.getByRole('timer')).toBeVisible()
    await button(page, 'Copy the private link').click()
    await noKey(page)
    const url = await page.evaluate(() => (window as unknown as { copied: string }).copied)
    await other.goto(url)
    await button(other, 'Yes, this is mine').click()
    await expect(other.getByRole('heading', { name: 'Same you. Second screen.' })).toBeVisible()
    await other.getByRole('link', { name: 'Go to the squad' }).click()
    await expect.poll(async () => (await h.get()).devices.length).toBe(2)
    await page.goto(h.paths + 'account/devices')
    const out = page.locator('[data-other-device] button')
    await out.click()
    const ask = page.getByRole('alertdialog')
    await ask.getByRole('button', { name: 'Cancel' }).click()
    await expect(out).toBeVisible()
    await fits(page)
    await out.click()
    await ask.getByRole('button', { name: 'Sign it out' }).click()
    await expect(out).toHaveCount(0)
    await other.reload()
    await expect(other.locator('[data-access-ended]')).toBeVisible()
    await expect(other.getByRole('heading', { name: 'This device is signed out.' })).toBeVisible()
    await expect(other.getByRole('link', { name: 'Get back in' })).toHaveAttribute('href', '#returning')
    await fits(other)
    await expect.poll(async () => (await h.get()).devices.map((d) => d.current)).toEqual([true])
  } finally {
    await other.close()
    await h.cleanup()
  }
})

test('An only device offers recovery first. A failed copy must never unmask a link', async ({
  browser,
  page,
}) => {
  const h = await players(browser, page, 2)
  try {
    const p = await h.via(1, 'account/sign-out')
    await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await button(p, 'Save a way back first').click()
    await expect(p.getByText('It signs you out everywhere else.')).toBeVisible()
    await expect(p.getByText(/cancels open invites/)).toHaveCount(0)
    await button(p, 'Make my private link').click()
    await expect.poll(async () => (await h.get(1)).hasBackup).toBe(true)
    await noKey(p)
    await p.goto(h.paths + 'account/device-add')
    await p.reload()
    await p.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }),
    )
    await button(p, 'Make a private link').click()
    await button(p, 'Copy the private link').click()
    await expect(p.locator('[data-copy-error]')).toBeVisible()
    await noKey(p)
    await button(p, 'Cancel this link').click()
    await expect(button(p, 'Make a private link')).toBeVisible()
    await fits(p)
  } finally {
    await h.cleanup()
  }
})

test('Profile deletion names what goes, needs an exact name and confirmation, and leaves the organiser in place', async ({
  browser,
  page,
}) => {
  const h = await players(browser, page, 2)
  try {
    await h.via(0, 'account/delete')
    await expect(button(page, 'Choose who takes over')).toBeVisible()
    await expect(button(page, 'Delete my profile')).toHaveCount(0)
    const p = await h.via(1, 'account/delete')
    await expect(p.getByRole('heading', { name: 'What stays' })).toBeVisible()
    const box = p.getByLabel('Type your name to confirm: Mate 1')
    await box.fill('mate 1')
    const remove = button(p, 'Delete my profile')
    await expect(remove).toBeDisabled()
    await box.fill('Mate 1')
    await remove.click()
    const ask = p.getByRole('alertdialog')
    await ask.getByRole('button', { name: 'Keep my profile' }).click()
    await fits(p)
    await remove.click()
    await ask.getByRole('button', { name: 'Delete my profile' }).click()
    await expect(p.getByRole('heading', { name: 'Your profile’s been deleted.' })).toBeVisible()
    // Restoring an app from the background must not restart that
    // squad's polling or overwrite the known reason with a generic 403.
    let reads = 0
    p.on('request', (r) => {
      if (new URL(r.url()).searchParams.get('group') === h.group) reads++
    })
    await p.evaluate(() => window.dispatchEvent(new Event('pageshow')))
    await p.waitForLoadState('networkidle')
    expect(reads).toBe(0)
    await expect(p.getByRole('heading', { name: 'Your profile’s been deleted.' })).toBeVisible()
    expect((await h.get()).group.players.find((x) => x.id === h.roster[1])?.retired).toBeTruthy()
  } finally {
    await h.cleanup()
  }
})

test('A full account goes back to all eight and a revoked slot can be reused', async ({
  browser,
  page,
}) => {
  const h = await players(browser, page, 1)
  const origin = new URL(h.paths).origin
  const headers = { origin, 'X-Riot': '1' }
  const post = async (client: typeof page.request, data: object) => {
    const r = await client.post(origin + '/api/riot', { headers, data: { group: h.group, ...data } })
    expect(r.ok()).toBe(true)
    return r.json()
  }
  try {
    for (let i = 1; i < 8; i++) {
      const other = await request.newContext()
      try {
        const r = await post(page.request, { op: 'issue', kind: 'link' })
        await post(other, { op: 'device', token: r.token.value })
      } finally {
        await other.dispose()
      }
    }
    await h.via(0, 'account/device-add')
    await expect(button(page, 'Make a private link')).toHaveCount(0)
    await button(page, 'See all eight').click()
    const rows = page.locator('[data-other-device]')
    await expect(rows).toHaveCount(7)
    await rows.last().getByRole('button').click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Sign it out' }).click()
    await expect(rows).toHaveCount(6)
    await button(page, 'Add another device').click()
    await expect(button(page, 'Make a private link')).toBeVisible()
    await fits(page)
  } finally {
    await h.cleanup()
  }
})

test('A sign-out does not succeed silently when the server is unreachable', async ({
  browser,
  page,
  context,
}) => {
  const h = await players(browser, page, 1)
  try {
    await h.via(0, 'account/sign-out')
    const leave = button(page, 'Sign out anyway')
    await expect(leave).toBeEnabled()
    await context.setOffline(true)
    await expect(page.getByText(/You’re offline. Try again when you’re connected./)).toBeVisible()
    await expect(page.getByText(/still signed in on the server/)).toHaveCount(0)
    await picture(page, 'offline-before-leaving')
    // A live page retains its context, but a sign-out must reach the server.
    await expect(leave).toBeDisabled()
    expect((await h.get()).devices.length).toBe(1)
    await context.setOffline(false)
    await expect(leave).toBeEnabled()
    expect((await h.get()).devices.length).toBe(1)
  } finally {
    await context.setOffline(false)
    await h.cleanup()
  }
})

it('Only a failed sign-out attempt warns about the session on the server', async ({ browser, page }) => {
  const h = await players(browser, page, 1)
  try {
    await h.via(0, 'account/sign-out')
    const leave = button(page, 'Sign out anyway')
    const warning = page.getByText(/still signed in on the server/)
    await expect(warning).toHaveCount(0)
    await page.route('**/api/riot**', (route) => {
      const r = route.request()
      return r.method() === 'POST' && r.postDataJSON().op === 'leave' ? route.abort() : route.continue()
    })
    await leave.click()
    await expect(warning.first()).toBeVisible()
    await picture(page, 'failed-sign-out')
    expect((await h.get()).devices.length).toBe(1)
  } finally {
    await h.cleanup()
  }
})

test('After signing out, offline history never claims the device is still signed in', async ({
  browser,
  page,
  context,
}) => {
  const h = await players(browser, page, 1)
  try {
    await h.via(0, 'account/sign-out')
    await expect
      .poll(() =>
        page.evaluate(
          async () =>
            !!(await navigator.serviceWorker.getRegistration())?.active && !!(await caches.match('/')),
        ),
      )
      .toBe(true)
    const previous = page.url()
    await button(page, 'Sign out anyway').click()
    await expect(page).toHaveURL(/#app$/)
    await context.setOffline(true)
    await page.goBack()
    if (page.url() !== previous) await page.goto(previous)
    await page.reload()
    await expect(page.locator('.offline-schedule')).toContainText('No signal, and nothing saved.')
    await picture(page, 'signed-out-offline')
    await expect(page.getByText(/still signed in on the server/)).toHaveCount(0)
  } finally {
    await context.setOffline(false)
    await h.cleanup()
  }
})
