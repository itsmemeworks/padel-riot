import { test, expect } from '@playwright/test'
import { it } from './intercepted'
import { fits } from './match-players'
import { make } from '../test/host'
test('profile, phrases and photo are one draft with local keyboard cropping', async ({ page }) => {
  await page.goto('/#demo/account/profile')
  const pageRoot = page.locator('.account-view'),
    court = pageRoot.locator('input[name=courtName]')
  await expect(pageRoot).toBeVisible()
  await court.fill('Zazu')
  await expect(pageRoot.locator('.card-rehearsal')).toContainText('Zazu')
  await pageRoot.getByRole('button', { name: /Change them/ }).click()
  await expect(page).toHaveURL(/\/account\/phrases$/)
  const form = page.locator('.player-sayings')
  const first = form.locator('input').first()
  await first.fill('Yep')
  if ((await form.locator('input').count()) === 1)
    await form.getByRole('button', { name: /Add/ }).click()
  const last = form.locator('input').last()
  await last.fill('yep')
  await expect(last).toHaveAttribute('aria-invalid', 'true')
  await last.fill('a b c')
  await expect(last).toHaveAttribute('aria-invalid', 'true')
  await last.fill('Gooooo')
  await pageRoot.getByRole('button', { name: 'Save your phrases', exact: true }).click()
  await expect(court).toHaveValue('Zazu')
  await expect(pageRoot.getByRole('button', { name: 'Save your card' })).toBeVisible()
  await expect(pageRoot.getByRole('button', { name: 'Keep theirs' })).toHaveCount(0)
  await pageRoot.locator('[data-account="photo"]').first().click()
  const pick = page.locator('.photo-choice input[type=file]')
  const img = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 360
    c.height = 210
    const ctx = c.getContext('2d')!
    ctx.fillStyle = 'green'
    ctx.fillRect(0, 0, 360, 210)
    ctx.fillStyle = 'orange'
    ctx.fillRect(120, 40, 80, 120)
    return c.toDataURL()
  })
  await pick.setInputFiles({
    name: 'day.png',
    mimeType: 'image/png',
    buffer: Buffer.from(img.split(',')[1], 'base64'),
  })
  const crop = page.locator('.photo-crop canvas')
  await expect(crop).toBeVisible()
  const before = await crop.evaluate((c: HTMLCanvasElement) => c.toDataURL())
  await crop.press('+')
  await crop.press('ArrowRight')
  await expect.poll(() => crop.evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(before)
  await page.getByRole('button', { name: 'Use this photo' }).click()
  await expect(court).toHaveValue('Zazu')
  await expect(pageRoot.getByRole('button', { name: 'Save mine' })).toHaveCount(0)
  await pageRoot.getByRole('button', { name: 'Save your card' }).click()
  // Wait for the signed-in identity to change. A transient toast can be
  // gone by the time a slow device releases the software keyboard.
  await expect(page.locator('.demo-as')).toContainText('Demo. You’re Zazu.')
  await page.reload()
  await expect(pageRoot).toBeVisible()
  if (!(await court.isVisible()))
    await pageRoot.locator('[data-account=profile]:visible').first().click()
  await expect(court).toHaveValue('Zazu')
  await expect(pageRoot.locator('.card-rehearsal')).toContainText('Yep')
  await expect(pageRoot.locator('.card-rehearsal img[src^="data:"]').first()).toBeVisible()
  await fits(page)
})
it('saving a phrase keeps my name draft and still warns about another device changing it', async ({
  page,
}) => {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, group } = await h.squad(4, true)
    const second = h.client()
    const token = (await admin.post({ op: 'issue', kind: 'link' })).token!.value
    await second.post({ op: 'device', group, token })
    const saved = async () => {
      const { board } = await admin.get()
      const p = board!.group.players.find((v) => v.id === board!.me)!
      return [p.name, p.courtName, p.alias]
    }
    let race = false
    await page.route('**/api/riot**', async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      const body = req.method() === 'POST' ? req.postDataJSON() : undefined
      const reply = await second.hit(body, url.search)
      if (race && body?.action?.phrases) {
        race = false
        await admin.act({ type: 'profile', name: 'Liv West', alias: body.action.alias })
      }
      await route.fulfill({ json: reply })
    })
    await page.goto('/#s/' + group + '/account/profile')
    const court = page.locator('.card-editor input[name=courtName]')
    const press = (name: string) => page.getByRole('button', { name, exact: true })
    async function phrase(text: string) {
      await press('Change them').click()
      await page.locator('.player-sayings input').first().fill(text)
      await press('Save your phrases').click()
      await expect(page.locator('.card-rehearsal')).toContainText(text)
    }
    await court.fill('Topper')
    await phrase('Nice')
    await expect(court).toHaveValue('Topper')
    await expect(press('Keep theirs')).toHaveCount(0)
    await expect(press('Save your card')).toBeVisible()
    expect(await saved()).toEqual(['Liv', 'Liv', 'Nice'])
    await press('Save your card').click()
    await expect.poll(saved).toEqual(['Liv', 'Topper', 'Nice'])
    await expect(press('Leave it as it was')).toHaveCount(0)
    await court.fill('Spins')
    race = true
    await phrase('Vamos')
    await expect(court).toHaveValue('Spins')
    await expect(press('Save mine')).toBeVisible()
    await expect(press('Keep theirs')).toBeVisible()
    expect(await saved()).toEqual(['Liv West', 'Topper', 'Vamos'])
    await press('Keep theirs').click()
    await expect(court).toHaveValue('Topper')
    await expect(page.locator('.card-editor input[name=name]')).toHaveValue('Liv West')
    await expect(press('Save mine')).toHaveCount(0)
    expect(await saved()).toEqual(['Liv West', 'Topper', 'Vamos'])
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

test('a saved display choice can follow this device again and honours less movement', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/#demo/account/look')
  const display = page.locator('.setting-appearance')
  await display.getByRole('button', { name: 'Light', exact: true }).click({ timeout: 5500 })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'day')
  await display.getByRole('button', { name: 'Same as my computer', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'day')
  await expect(display.getByRole('switch')).toBeDisabled()
  await expect(display.getByRole('switch')).toHaveAttribute('aria-checked', 'true')
  await fits(page)
})
test('phone has pushed pages, wide screens keep the settings destinations beside your card', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#demo/account')
  const section = page.locator('.account-view'),
    profile = section.locator('[data-account=profile]:visible')
  await expect(profile.first()).toBeVisible({ timeout: 6000 })
  await expect(page.locator('main input[name=name]')).not.toBeVisible()
  await profile.first().click()
  await expect(section.locator('input[name=name]')).toBeVisible()
  await page.goBack()
  await expect(profile.first()).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(section.locator('input[name=name]')).toBeVisible()
  await expect(profile.first()).toBeVisible()
  await section.locator('[data-account=language]').first().click()
  await expect(section.locator('.languages-list button')).toHaveCount(10)
  await fits(page)
})

it('you can leave a slow language behind without a late failure replacing the latest choice', async ({
  page,
}) => {
  let release!: () => void
  const hold = new Promise<void>((resolve) => {
    release = resolve
  })
  const pt = /\/(?:assets\/pt-[\w-]+\.js|src\/locales\/pt\.json)(?:\?.*)?$/
  const list = page.locator('.languages-list')
  const pick = (code: string) => list.locator('button[lang=' + code + ']')
  await page.route(pt, async (r) => {
    await hold
    await r.abort('failed')
  })
  try {
    await page.goto('/#demo/account/language')
    const flight = page.waitForRequest(pt)
    await pick('pt').click()
    await flight
    await expect(pick('pt')).toBeDisabled()
    await expect(pick('nl')).toBeEnabled()
    await pick('nl').click()
    await expect(page.locator('html')).toHaveAttribute('lang', /^nl/)
    const failed = page.waitForEvent('requestfailed', {
      predicate: (r) => pt.test(new URL(r.url()).pathname),
    })
    release()
    await failed
    await expect(pick('nl')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.setting-alert')).toHaveCount(0)
    await pick('pt').click()
    await expect(page.locator('.setting-alert')).toBeVisible()
    await page.unroute(pt)
    await page.locator('.setting-alert button').click()
    await expect(pick('pt')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.setting-alert')).toHaveCount(0)
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
  }
})

test('language names stay recognisable after a change and the selected row has a tick', async ({
  page,
}) => {
  await page.goto('/#demo/account/language')
  const rows = page.locator('.languages-list')
  const option = (code: string) => rows.locator('button[lang=' + code + ']')
  await expect(option('fi').locator('b')).toHaveText('Suomi')
  await expect(option('fi').locator('small')).toHaveText('Finnish')
  await expect(option('fi').locator('small')).toHaveAttribute('lang', 'en')
  await expect(option('en').locator('small')).toHaveCount(0)
  await expect(option('en')).toHaveAttribute('aria-pressed', 'true')
  await expect(option('en').locator('.language-tick svg')).toBeVisible()
  await option('es').click()
  await expect(option('fi').locator('small')).toHaveText(/fin[eé]s/i)
  await expect(option('fi').locator('b')).toHaveText('Suomi')
  await expect(option('en').locator('small')).toHaveText(/ingl[eé]s/i)
  await expect(option('es')).toHaveAttribute('aria-pressed', 'true')
  await expect(option('en').locator('.language-tick svg')).toHaveCount(0)
  await expect(option('es').locator('.language-tick svg')).toBeVisible()
  await fits(page)
})

it('a failed choice names both languages and retries the same download', async ({ page }) => {
  const match = /\/(?:assets\/it-[\w-]+\.js|src\/locales\/it\.json)(?:\?.*)?$/
  await page.route(match, (r) => r.abort('failed'), { times: 1 })
  await page.goto('/#demo/account/language')
  const italian = page.locator('.languages-list button[lang=it]')
  await italian.click()
  const warning = page.getByRole('alert').filter({ hasText: 'Italian didn’t download.' })
  await expect(warning).toContainText('You’re still in English.')
  await expect(page.locator('html')).toHaveAttribute('lang', /^en/)
  await warning.getByRole('button', { name: 'Try Italian again' }).click()
  await expect(italian).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveAttribute('lang', /^it/)
  await expect(page.locator('.setting-alert')).toHaveCount(0)
})
