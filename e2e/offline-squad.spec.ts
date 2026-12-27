import { test, expect, type Page } from '@playwright/test'
import { players, fits } from './match-players'

test('the court and both teams survive an offline reload without alerts, and disappear on sign-out', async ({
  page,
  browser,
  context,
}) => {
  const s = await players(browser, page, 4)
  try {
    const game = (
      await s.act(0, {
        type: 'book',
        booking: { ...s.booking, link: 'https://app.playtomic.com/t/NoCache1' },
      })
    ).game!
    for (let i = 0; i < 4; i++) await s.act(i, { type: 'answer', game, yes: true })
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: true })
    await s.act(0, { type: 'pair', game })
    await page.addInitScript(() => {
      if ('Notification' in window)
        Object.defineProperty(Notification, 'requestPermission', {
          value: async () => {
            Reflect.set(window, 'asked', true)
            return 'denied'
          },
        })
    })
    await s.via(0, 'match/' + game)
    const skip = page.getByRole('button', { name: 'Just tell me' })
    await expect(skip).toBeVisible()
    const sealed = await page.evaluate(() => localStorage.getItem('riot:offline')!)
    expect(JSON.parse(sealed).games[0].players).toEqual([])
    await skip.click()
    const opened = await page.evaluate(() => localStorage.getItem('riot:offline')!)
    expect(JSON.parse(opened).games[0].players.sort()).toEqual(['Finn', 'Jay', 'Maya', 'Zoe'])
    expect(JSON.parse(opened).games[0].sealedDraw).toBe(false)
    await expect(page.getByText(/Harbour/).first()).toBeVisible()
    await expect
      .poll(() =>
        page.evaluate(async () => Boolean((await navigator.serviceWorker?.getRegistration())?.active)),
      )
      .toBeTruthy()
    await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/')))).toBeTruthy()
    expect(await page.evaluate(() => Reflect.get(window, 'asked'))).toBeFalsy()
    const saved = await page.evaluate(async () => ({
      urls: await Promise.all(
        (await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => r.url)),
      ),
      view: localStorage.getItem('riot:offline'),
    }))
    expect(
      saved.urls.flat().some((u) => u.includes('/api/') || u.includes('#') || u.includes('NoCache1')),
    ).toBeFalsy()
    expect(saved.view).toContain('Harbour')
    expect(saved.view).not.toMatch(
      /NoCache1|requests|devices|notification|recovery|invite|predictions|message|photo|alias/i,
    )
    await context.setOffline(true)
    await page.reload()
    const schedule = page.locator('.offline-schedule')
    await expect(schedule).toBeVisible()
    for (const word of ['Nine Lobs', '14:00', 'West', 'Harbour', 'Maya', 'Finn', 'Jay', 'Zoe', 'Saved'])
      await expect(schedule).toContainText(word)
    await expect(schedule.getByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(page.locator('form')).toHaveCount(0)
    await fits(page)
    const reload = async (value: string) => {
      await page.evaluate((v) => localStorage.setItem('riot:offline', v), value)
      await page.reload()
      await expect(schedule).toContainText('Harbour')
      await expect(schedule).toContainText('14:00')
    }
    await reload(sealed)
    await expect(schedule).toContainText('The draw’s done.')
    await expect(schedule).not.toContainText(/Maya|Finn|Jay|Zoe|Teams weren’t out yet/)
    const legacy = JSON.parse(opened)
    delete legacy.games[0].sealedDraw
    await reload(JSON.stringify(legacy))
    await expect(schedule).not.toContainText(/Maya|Finn|Jay|Zoe|draw’s done|Teams weren’t out yet/)
    await reload(opened)
    await expect(schedule).toContainText('Maya')
    const other = new URL('/#s/00000000-1111-2222-3333-444444444444/', s.paths).href
    await page.goto(other)
    await expect(schedule).toContainText('No signal, and nothing saved.')
    await expect(schedule).not.toContainText('Nine Lobs')
    const entry = new URL('/#app', s.paths).href
    await page.goto(entry)
    await page.reload()
    await expect(schedule).toContainText('Harbour')
    await context.setOffline(false)
    await expect(schedule).toHaveCount(0)
    await page.goto(s.paths + 'devices')
    await page.getByRole('button', { name: 'Sign out here', exact: true }).click()
    await page.getByRole('button', { name: 'Sign out anyway', exact: true }).click()
    await expect.poll(() => page.evaluate(() => localStorage.getItem('riot:offline'))).toBeNull()
    await context.setOffline(true)
    await page.reload()
    await expect(schedule).toContainText('No signal, and nothing saved.')
    await expect(page.locator('body')).not.toContainText('Harbour')
    await expect(page.locator('body')).not.toContainText('Nine Lobs')
  } finally {
    await context.setOffline(false)
    await s.cleanup()
  }
})

function savedLanguage(page: Page) {
  return page.evaluate(async () => {
    const names = (await caches.keys()).filter((name) => name.startsWith('riot-shell-'))
    return names.length === 1 && (await caches.match('/', { cacheName: names[0] }))
      ? names[0].slice(-2)
      : ''
  })
}

test('a switched language survives an offline restart on the same worker', async ({
  page,
  browser,
  context,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.via(0, 'account/language')
    const choiceOf = (code: string) => page.locator('.languages-list button[lang="' + code + '"]')
    await expect(choiceOf('en')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => savedLanguage(page)).toBe('en')
    const worker = () =>
      page.evaluate(async () => (await navigator.serviceWorker.ready).active?.scriptURL)
    const before = await worker()
    await choiceOf('es').click()
    await expect(choiceOf('es')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => savedLanguage(page)).toBe('es')
    expect(await worker()).toBe(before)
    await context.setOffline(true)
    await page.reload()
    await expect(page.locator('.offline-schedule')).toContainText('Reintentar')
  } finally {
    await context.setOffline(false)
    await s.cleanup()
  }
})

test('losing the network during a language change keeps the last complete offline app', async ({
  page,
  browser,
  context,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.via(0, 'account/language')
    const choiceOf = (code: string) => page.locator('.languages-list button[lang="' + code + '"]')
    await expect(choiceOf('en')).toHaveAttribute('aria-pressed', 'true')
    await choiceOf('es').click()
    await expect.poll(() => savedLanguage(page)).toBe('es')
    // The demo can switch back to built-in English when the live squad
    // is already read-only. The replacement shell cannot download yet.
    await page.goto(new URL('/#demo/book', s.paths).href)
    await page.locator('.demo-change').click()
    const choice = page.locator('.demo-prefs .language-control select')
    await expect(choice).toHaveValue('es')
    await context.setOffline(true)
    await choice.selectOption('en')
    await expect(choice).toHaveValue('en')
    await page.goto(s.paths)
    await page.reload()
    await expect(page.locator('.offline-schedule')).toContainText('Try again')
  } finally {
    await context.setOffline(false)
    await s.cleanup()
  }
})
