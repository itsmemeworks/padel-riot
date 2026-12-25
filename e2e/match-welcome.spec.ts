import { it } from './intercepted'
import { test, expect } from '@playwright/test'
import { make, data } from '../test/host'
import { HOUR, localTime } from '../shared/model'

test('theme, progress, Next and profile links work on a first visit', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/#demo/start')
  await page.getByRole('button', { name: 'Light mode' }).click()
  const progress = page.locator('.progress-pips .current span')
  const elapsed = () => progress.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)
  await expect.poll(elapsed).toBeGreaterThan(0.014)
  await page.getByRole('button', { name: 'Pause stories' }).click()
  const paused = await elapsed()
  await page.waitForTimeout(320)
  expect(Math.abs((await elapsed()) - paused)).toBeLessThan(0.01)
  const next = page.locator('.story-actions button').first()
  const fixed = await next.boundingBox()
  const different = new Set()
  for (let i = 0; i < 7; i++) {
    const art = page.locator('.onboard .story-art')
    await expect(art).toBeVisible()
    different.add(await art.getAttribute('class'))
    const point = await next.boundingBox()
    expect(Math.abs(point!.x - fixed!.x)).toBeLessThan(1)
    expect(Math.abs(point!.y - fixed!.y)).toBeLessThan(1)
    if (i > 0) {
      const previous = await page.locator('.story-actions button').last().boundingBox()
      expect(previous!.x).toBeGreaterThan(fixed!.x + fixed!.width)
    }
    if (i < 6) await next.click()
  }
  expect(different.size).toBe(7)
  await page.getByRole('button', { name: 'Previous' }).click()
  await page.getByRole('button', { name: 'Play stories' }).click()
  await expect(page.locator('.story-art.art-alert')).toBeVisible({ timeout: 13000 })
  await page.getByRole('button', { name: 'Go home' }).click()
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
    await expect(page.locator('.player-title')).toBeVisible()
    await page.goBack()
    await expect(page.locator('.night-home')).toBeVisible()
  }
  await page.locator('.home-game').getByRole('button', { name: 'View match' }).first().click()
  await expect(page).toHaveURL(/#demo\/match\//)
  await page.getByRole('button', { name: 'Dark mode' }).click()
  await expect(page.locator('.app.day')).toHaveCount(0)
})
test('stories wait when the device prefers reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/start')
  await expect(page.getByRole('button', { name: 'Play stories' })).toBeVisible()
  await expect(page.locator('.progress-pips .current span')).toHaveCSS('animation-play-state', 'paused')
  await expect(page.locator('.onboard .art-squad')).toBeVisible()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.locator('.onboard .art-draw')).toBeVisible()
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
    await page.goto(home + '/start')
    await expect(page.getByRole('heading', { level: 1, name: 'You’re in, Aa!' })).toHaveCount(1)
    const welcome = page.locator('.welcome-page')
    await expect(welcome.locator('h1').first()).toBeInViewport({ ratio: 1 })
    await expect(welcome.locator('.arrival .face-link')).toHaveCount(2)
    const pieces = await welcome.locator('.arrival .burst i').evaluateAll(
      (nodes) =>
        nodes.filter((el) => {
          for (const effect of el.getAnimations()) {
            effect.pause()
            effect.currentTime = 280
          }
          const box = el.getBoundingClientRect()
          return box.width >= 5 && box.height >= 5 && Number(getComputedStyle(el).opacity) > 0.3
        }).length,
    )
    expect(pieces).toBeGreaterThan(14)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(welcome.locator('.burst i').first()).toBeHidden()
    await expect(welcome.getByRole('button', { name: 'I’m in', exact: true })).toBeInViewport({
      ratio: 1,
    })
    await expect(welcome.getByText('Keep access if you lose your phone')).toHaveCount(0)
    await page.locator('.photo-choice input').setInputFiles('public/ball.webp')
    await expect(page.locator('.photo-choice img')).toHaveAttribute('src', /^data:image\/jpeg/)
    await page.getByRole('button', { name: 'Save photo' }).click()
    await expect(page.locator('.account-btn img')).toBeVisible()
    await page.locator('.first-step').getByRole('button', { name: 'Match chat' }).click()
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
  await expect(page.locator('.import-steps')).toContainText('Share → Share externally → Copy')
  const reference = 'https://app.playtomic.com/matches/11111111-1111-4111-a111-111111111111'
  await page.getByLabel('Playtomic share', { exact: true }).fill(reference)
  await expect(page.locator('.hint.warn')).toContainText('Choose Share externally')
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
  await expect(
    page.getByText('Check the date, time and venue. Only the schedule was read.'),
  ).toBeVisible({ timeout: 33000 })
  await expect(page.locator('.booking-page input[type=date]')).toHaveValue('2037-12-23')
  await expect(page.locator('.booking-page input[type=time]')).toHaveValue('15:30')
  await expect(page.locator('.booking-page input[type=number]')).toHaveValue('90')
  await expect(page.locator('.booking-page input[type=url]')).toHaveValue(reference)
  await expect(page.locator('.booking-page')).not.toContainText('Player One')
  await expect(page.locator('.booking-page form .btn.primary')).toBeDisabled()
  expect(unexpected).toEqual([])
})
