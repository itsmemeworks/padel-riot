import { it } from './intercepted'
import { picture } from './readability'
import { test, expect } from '@playwright/test'
import { make, data } from '../test/host'
import { HOUR, localTime } from '../shared/model'

test('theme, progress, Next and profile links work on a first visit', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/#demo/start')
  await page.getByRole('button', { name: 'Light mode' }).click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const progress = page.locator('.tour-line .now i')
  const elapsed = () => progress.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)
  await expect.poll(elapsed).toBeGreaterThan(0.014)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  const paused = await elapsed()
  await page.waitForTimeout(320)
  expect(Math.abs((await elapsed()) - paused)).toBeLessThan(0.01)
  const next = page.locator('.tour-actions button').first()
  const fixed = await next.boundingBox()
  const different = new Set()
  for (let i = 0; i < 7; i++) {
    const art = page.locator('.tour-art')
    await expect(art).toBeVisible()
    different.add(await art.getAttribute('data-scene'))
    const point = await next.boundingBox()
    expect(Math.abs(point!.x - fixed!.x)).toBeLessThan(1)
    expect(Math.abs(point!.y - fixed!.y)).toBeLessThan(1)
    if (i > 0) {
      const previous = await page.locator('.tour-actions button').last().boundingBox()
      expect(previous!.x > fixed!.x + fixed!.width || previous!.y > fixed!.y + fixed!.height).toBe(true)
    }
    if (i < 6) await next.click()
  }
  expect(different.size).toBe(7)
  await page.keyboard.press('ArrowLeft')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('.tour-art[data-scene="7"]')).toBeVisible({ timeout: 13000 })
  await page.getByRole('button', { name: 'Go to the squad' }).click()
  await page.reload()
  await expect(page.locator('.app.day')).toBeVisible()
  await expect(page.locator('button button')).toHaveCount(0)
  for (const selector of [
    '.home-game button.court-aim',
    '.home-league .night-row',
    '.home-league .night-row .avatar',
    '.home-league .night-row .grow',
  ]) {
    await page.locator(selector).first().click()
    await expect(page).toHaveURL(/#demo\/player\//)
    await expect(page.locator('.pass-card')).toBeVisible()
    await page.goBack()
    await expect(page.locator('.night-home')).toBeVisible()
  }
  await page.locator('.home-game').getByRole('button', { name: 'View match' }).first().click()
  await expect(page).toHaveURL(/#demo\/match\//)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'day')
  // In the squad, appearance lives in the account. The choice survives a return to the match.
  await page.goto('/#demo/account/look')
  const options = page.locator('.setting-appearance')
  await expect(options.getByRole('button', { name: 'Light', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await options.getByRole('button', { name: 'Dark', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await page.goBack()
  await expect(page).toHaveURL(/#demo\/match\//)
  await expect(page.locator('.app.day')).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
})
test('stories wait when the device prefers reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/start')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await expect(page.locator('.tour-line .now i')).toHaveCount(0)
  await expect(page.locator('.tour-art[data-scene="1"]')).toBeVisible()
  await page.locator('.tour-actions').getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.locator('.tour-art[data-scene="2"]')).toBeVisible()
})
it('two members can chat about a booking before either RSVPs and choose a profile photo during welcome', async ({
  page,
}) => {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, members, group } = await h.squad(2, true)
    await admin.act({ type: 'prefs', name: data.name, settings: { ...data.settings, photos: true } })
    const booking = {
      ...localTime(h.rt.now!() + HOUR),
      minutes: 90,
      court: '2',
      venue: 'Sports Centre',
      link: '',
    }
    const id = (await admin.act({ type: 'book', booking })).game!
    const actor = members[1]
    await page.route('**/api/riot**', async (route) => {
      const request = route.request(),
        url = new URL(request.url())
      if (
        url.searchParams.has('wait') &&
        Number(url.searchParams.get('rev')) === (await h.rt.store.revision(group))
      )
        return route.fulfill({ json: { unchanged: true } })
      await route.fulfill({
        json: await actor.hit(
          request.method() === 'POST' ? request.postDataJSON() : undefined,
          url.search,
        ),
      })
    })
    const home = '/#s/' + group
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'vibrate', {
        value: (length: number) => {
          document.documentElement.dataset.taps =
            (document.documentElement.dataset.taps ?? '') + length + ','
          return true
        },
      })
    })
    await page.goto(home + '/start')
    const welcome = page.locator('.gate-arrival')
    await expect(welcome.locator('h1')).toBeInViewport({ ratio: 1 })
    await expect(welcome.getByRole('button', { name: 'Skip' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: 'You’re in, Aa.' })).toHaveCount(1)
    await expect(welcome.locator('.arrival-you, .court-spot:not(.vacant) button')).toHaveCount(2)
    await expect(welcome.locator('.arrival-you')).toBeInViewport()
    await expect(page.locator('html')).toHaveAttribute('data-taps', '8,20,')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(welcome.getByRole('button', { name: /^I’m in for/ })).toBeInViewport({ ratio: 1 })
    await page.reload()
    await expect(welcome.getByRole('button', { name: 'Skip' })).toHaveCount(0)
    await expect(welcome.locator('.door-flow')).toHaveAttribute('data-stage', '3')
    await expect(welcome.getByText('Keep access if you lose your phone')).toHaveCount(0)
    await page.locator('.photo-choice input').setInputFiles('public/ball.webp')
    await expect(page.locator('.photo-choice img')).toHaveAttribute('src', /^data:image\/jpeg/)
    await page.getByRole('button', { name: 'Save photo' }).click()
    await expect(page.locator('.arrival-you img')).toBeVisible()
    await page.locator('.landing-options').getByRole('button', { name: 'Match chat' }).click()
    await expect(page).toHaveURL(new RegExp('/chat/' + id))
    await page.getByLabel('Message', { exact: true }).fill('Who else is free?')
    await page.getByRole('button', { name: 'Send message' }).click()
    await expect(page.locator('.bubble')).toHaveText('Who else is free?')
    await page.goto(home)
    await page.locator('.first-scene').getByRole('button', { name: 'Start the arguing' }).click()
    await expect(page.locator('.bubble')).toHaveText('Who else is free?')
    const m = (await admin.get()).board!.group.games.find((m) => m.id === id)!
    expect(m.slots).toHaveLength(0)
    expect(Object.keys(m.answers)).toHaveLength(0)
    await page.goto('about:blank')
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
test('Share externally explains a bare link. A screenshot supplies just the schedule on device.', async ({
  page,
  baseURL,
}) => {
  const unexpected: string[] = []
  page.on('request', (r) => {
    if (r.method() !== 'GET' || new URL(r.url()).origin !== new URL(baseURL!).origin)
      unexpected.push(r.method())
  })
  await page.goto('/#demo/book')
  await page.getByRole('button', { name: 'Paste the message' }).click()
  await expect(page.locator('main')).toContainText('Share, then Share externally')
  const reference = 'https://app.playtomic.com/matches/11111111-1111-4111-a111-111111111111'
  await page.getByLabel(/Playtomic share/).fill(reference)
  await page.getByRole('button', { name: 'Use details' }).click()
  await expect(page.getByRole('heading', { name: 'That’s only a link.' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Read a screenshot/ })).toBeVisible()
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 720
    const p = c.getContext('2d')!
    p.fillStyle = '#fff'
    p.fillRect(0, 0, c.width, c.height)
    p.fillStyle = '#0D1535'
    p.font = '32px sans-serif'
    p.fillText('PADEL', 52, 90)
    p.fillText('Wednesday 23 December 2037 15:30 - 17:00', 52, 212)
    p.fillText('Private match', 52, 324)
    p.fillText('Player One    Someone Else', 52, 572)
    return c.toDataURL().split(',')[1]
  })
  const image = page.locator('input[accept*="image"]')
  await image.setInputFiles({
    name: 'screen.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  })
  await expect(page.getByRole('heading', { name: 'Is it Riverside Padel?' })).toBeVisible({
    timeout: 33000,
  })
  const send = page.getByRole('button', { name: 'Tell everyone' })
  await expect(send).toHaveCount(0)
  await expect(page.locator('[data-ink=venue]')).toContainText('Our guess')
  await picture(page, 'screenshot-guess')
  await page.getByRole('button', { name: 'Yes, Riverside Padel' }).click()
  await expect(
    page.getByText('Check the date, time and venue. Only the schedule was read.'),
  ).toBeVisible()
  const stub = page.locator('.ticket-stub')
  await expect(stub.locator('[data-ink=day]')).toContainText('23 Dec')
  await expect(stub.locator('[data-ink=time]')).toContainText('15:30')
  await expect(stub.locator('[data-ink=time]')).toContainText('17:00')
  await expect(page.locator('.ticket-row[href]')).toHaveAttribute('href', reference)
  await expect(page.locator('.book-ticket')).not.toContainText(/Player One|Someone Else/)
  await expect(send).toBeDisabled()
  const check = page.getByRole('checkbox', { name: 'I’ve checked the date, time and venue' })
  await expect(check).not.toBeChecked()
  await picture(page, 'screenshot-review')
  await check.check()
  await expect(send).toBeEnabled()
  await check.uncheck()
  await expect(send).toBeDisabled()
  await page.locator('.ask-cap').getByRole('button', { name: 'Back' }).click()
  const discard = page.getByRole('alertdialog')
  await discard.getByRole('button', { name: 'Leave', exact: true }).click()
  await expect(page.locator('.book-ticket')).toHaveCount(0)
  await page.goto('/#demo/book')
  await expect(page.locator('.book-ticket[data-mode=start]')).toBeVisible()
  await expect(page.locator('.ticket-row[href]')).toHaveCount(0)
  await expect(send).toHaveCount(0)
  await picture(page, 'screenshot-discarded')
  expect(unexpected).toEqual([])
})

test('the seven-part tour starts paused, advances on command and pauses again on losing focus', async ({
  page,
}) => {
  await page.goto('/#demo/tour')
  const play = page.getByRole('button', { name: 'Play', exact: true })
  const pause = page.getByRole('button', { name: 'Pause', exact: true })
  const h = page.locator('.court-tour h1')
  await expect(play).toBeVisible()
  await expect(h).toHaveText('Say if you’re in.')
  await page.keyboard.press('ArrowRight')
  await expect(h).toHaveText('Too many? One rests.')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  await expect(pause).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(play).toBeVisible()
  await expect(h).toHaveText('Say if you’re in.')
  await page.getByRole('button', { name: 'Part 7 of 7' }).click()
  await expect(h).toHaveText('No pointless buzzing.')
  await expect(page.getByRole('button', { name: 'Choose your alerts' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/#demo\/home$/)
  await expect(page.locator('.night-home')).toBeVisible()
})
