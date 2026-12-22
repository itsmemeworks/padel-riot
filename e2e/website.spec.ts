import { test, expect } from '@playwright/test'
import { staticSite } from './match-site'
import { readFile, readdir } from 'node:fs/promises'
import { deployForBuild, upstream, website } from '../shared/source'

const folder = new URL('../build/website/', import.meta.url)
const html = new URL('index.html', folder)

test('the public website keeps the demo local and opens the right project and installer', async ({
  page,
}) => {
  expect((await readdir(folder)).sort()).toEqual([
    'assets',
    'ball.webp',
    'club.webp',
    'cover.png',
    'es',
    'fonts',
    'index.html',
    'logo.svg',
    'share-en.jpg',
    'share-es.jpg',
  ])
  const body = await readFile(html, 'utf8')
  expect(body).toContain("connect-src 'none'")
  expect(body).not.toContain('/api/riot')
  const errors: string[] = []
  const requests = await staticSite(page)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 100))
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '#join/private')
  await expect(page).toHaveURL(website + '#top')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', website)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    website + 'share-en.jpg',
  )
  await expect(page.locator('a[href="#app"],a[href="#create"]')).toHaveCount(0)
  const nav = page.locator('.public-nav')
  const github = nav.getByRole('link', { name: 'GitHub', exact: true })
  const host = nav.getByRole('link', { name: 'Open app', exact: true })
  await expect(page.locator('.splash')).not.toContainText(/£|Self-host|Cloudflare|Free beta/)
  await expect(page.locator('.splash .cta a')).toHaveCount(2)
  await expect(github).toHaveAttribute('href', upstream)
  await expect(host).toHaveAttribute('href', 'https://cloud.padelriot.app/')
  await expect(page.locator('.lead .new-squad')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/#create',
  )
  await expect(page.locator('.public-nav .app-link')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/',
  )
  const start = page.viewportSize()!
  for (const width of [320, 360, 390, 740, 741, 820, 1024, 1152, 1440]) {
    await page.setViewportSize({ width, height: 840 })
    await expect(github).toBeVisible()
    await expect(host).toBeVisible()
    const overflow = await page.evaluate(async () => {
      await document.fonts.ready
      // WebKit resolves the viewport change before relaying the new inner size
      // to every child when switching between the two hero layouts.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      return Array.from(
        document.querySelectorAll<HTMLElement>(
          'html, .public-nav, .site-launch, .lead, .micro, .hosting, .host-choices, .host-future, .self-choice, .site-foot',
        ),
      )
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className || 'page')
    })
    expect(overflow, 'width ' + width).toEqual([])
    const right = await nav.evaluate((el) => el.getBoundingClientRect().right)
    expect(right).toBeLessThanOrEqual(width + 1)
  }
  await page.setViewportSize(start)
  const menu = nav.getByRole('button', { name: 'Navigation' })
  if (await menu.isVisible()) await menu.click()
  await nav.getByRole('link', { name: 'Pricing' }).click()
  await expect(page).toHaveURL(website + '#hosting')
  const choices = page.locator('#hosting')
  await expect(choices.getByText('Free beta', { exact: true })).toBeVisible()
  await expect(choices.locator('.host-future')).toContainText('No automatic charges')
  await expect(choices.locator('.host-future')).toContainText('four on court')
  await expect(choices.locator('.self-choice')).toContainText('4–16 players')
  await expect(choices.locator('.self-choice')).toContainText('You manage updates and backups.')
  await expect(choices.locator('.plan-included a')).toHaveCount(6)
  const comparison = choices.locator('.plan-comparison')
  await expect(comparison.locator('tbody tr')).toHaveCount(7)
  await expect(comparison).toContainText('Private support and replies in the app')
  await expect(comparison).toContainText('One squad per installation')
  await expect(comparison).toContainText('across linked squads')
  await comparison.getByRole('button', { name: 'Match features' }).click()
  await expect(comparison.locator('tbody tr')).toHaveCount(9)
  await expect(comparison).toContainText('Partner stats, form and head-to-head')
  await expect(comparison.getByRole('button', { name: 'Match features' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await comparison.getByRole('button', { name: 'Hosting' }).click()
  await expect(choices.getByText(/£1.49 per player per month/)).toBeVisible()
  await expect(choices.locator('.host-future a')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/#create',
  )
  await expect(choices.getByRole('link', { name: 'View on GitHub' })).toHaveAttribute('href', upstream)
  const community = choices.getByRole('link', { name: 'Join the discussion' })
  await expect(community).toHaveAttribute('href', upstream + '/discussions/5')
  await expect(community).toHaveAttribute('rel', 'noreferrer')
  const routes = choices.locator('.install-routes a')
  await expect(routes).toHaveCount(2)
  await expect(routes.first()).toHaveAttribute('href', upstream)
  await expect(routes.last()).toHaveAttribute('href', '#install')
  await choices.getByRole('link', { name: 'Deploy to Cloudflare' }).click()
  await expect(page).toHaveURL(website + '#install')
  const code = page.getByLabel('Your private setup code', { exact: true })
  await expect(code).toHaveAttribute('type', 'password')
  await expect(code).toHaveValue(/.{24,}/)
  const deploy = page.getByRole('link', { name: 'Deploy to Cloudflare' })
  await expect(deploy).toHaveAttribute('href', deployForBuild())
  await expect(deploy).toHaveAttribute('rel', 'noreferrer')
  await expect(page.getByText(/Paste your code into RIOT_SETUP_CODE/)).toBeVisible()
  const practice = page.getByRole('link', { name: 'Try organiser setup first' })
  const original = await code.inputValue()
  await page.getByRole('button', { name: 'Show code' }).click()
  await practice.click()
  await expect(page.getByText('Practice run', { exact: true })).toBeVisible()
  await expect(code).toHaveCount(0)
  await expect(page).toHaveURL(website + '#install/practice')
  await page.getByRole('link', { name: 'Exit', exact: true }).click()
  await expect(page).toHaveURL(website + '#install')
  await expect(code).toHaveAttribute('type', 'password')
  await expect(code).toHaveValue(original)
  await practice.click()
  for (const name of [
    'Continue',
    'Continue',
    'Preview squad',
    'Try saving the link',
    'Continue to invites',
  ])
    await page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByRole('link', { name: 'Exit', exact: true })).toHaveAttribute('href', '#install')
  await page.getByRole('link', { name: 'Back to setup', exact: true }).click()
  await expect(code).toHaveValue(original)
  await practice.click()
  await page.goBack()
  await expect(code).toHaveValue(original)
  expect(
    await page.evaluate(
      (value) =>
        [
          location.href,
          JSON.stringify(history.state),
          JSON.stringify(localStorage),
          JSON.stringify(sessionStorage),
        ].some((s) => s?.includes(value)),
      original,
    ),
  ).toBe(false)
  await page.goto(website + '#numbers')
  const chat = page.locator('.thursday-chat')
  await page.getByRole('button', { name: /Maya against Finn,/ }).click()
  await expect(chat).toContainText('off the glass')
  await page.getByRole('button', { name: 'Partners', exact: true }).click()
  await page.getByRole('button', { name: /Liv with Finn,/ }).click()
  await expect(chat).toContainText('both called “yours”')
  await page.goto(website + '#install')
  await expect(code).not.toHaveValue(original)
  await expect(code).toHaveAttribute('type', 'password')
  await expect(deploy).toHaveAttribute('href', deployForBuild())
  expect(requests).toEqual([])
  expect(errors).toEqual([])
})

test('links in the README open the exact two players and share only their public comparison', async ({
  page,
}) => {
  await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8')
  const links = [
    ...readme.matchAll(/https:\/\/[^\s)]+\/#numbers\/(?:partners|rivals)\/[a-z]+\/[a-z]+/g),
  ].map((m) => m[0])
  expect(links.length).toBeGreaterThanOrEqual(4)
  const chat = page.locator('.thursday-chat')
  for (const link of links) {
    const [, mode, left, right] = new URL(link).hash.split('/')
    await page.goto(link)
    await expect(page.locator('.fight-person b')).toHaveText(
      [left, right].map((x) => x[0].toUpperCase() + x.slice(1)),
    )
    await expect(
      page.getByRole('button', { name: mode === 'partners' ? 'Partners' : 'Rivals', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(chat).toBeInViewport()
    await expect(page.locator('.face-card')).toBeInViewport()
    await chat.getByRole('button', { name: 'Share pair' }).click()
    await expect(chat.getByLabel('Text to share')).toHaveValue(link)
  }
  await page.goto(website + '#numbers/rivals/maya/finn')
  await page.getByRole('button', { name: 'Partners', exact: true }).click()
  await expect(page).toHaveURL(website + '#numbers/partners/maya/finn')
  await page.reload()
  await expect(chat).toContainText('I thought you meant the point.')
  await page.goto(website + '#numbers/partners/maya/maya')
  await expect(page).toHaveURL(website + '#top')
  await page.goto(website + '#numbers/partners/maya/unknown')
  await expect(page).toHaveURL(website + '#top')
})

test('the hosting comparison opens a local rehearsal and every highlight preserves the form', async ({
  page,
}) => {
  const requests = await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 660 })
  await page.goto(website)
  await page.locator('.site-foot a[href="#hosting"]').click()
  await expect(page).toHaveURL(website + '#hosting')
  await expect(page.locator('.self-choice')).toContainText('No Padel Riot subscription.')
  await expect(page.locator('.host-future')).toContainText('One pass covers the whole month.')
  await page.locator('.host-rehearsal').click()
  const tour = page.locator('.feature-tour')
  const form = page.locator('form.setup-fields')
  await expect(form.locator('.setup-pricing')).toHaveCount(0)
  await form.locator('input').first().fill('Thursday 7pm')
  for (const [i, title] of [
    'Fair rotation',
    'Team draws',
    'Match chat',
    'Live stats',
    'Season cups',
  ].entries()) {
    const button = tour.getByRole('button', { name: title, exact: true })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(tour.locator('button[aria-pressed=true]')).toHaveCount(1)
    await expect(tour.locator('strong')).toHaveText(title)
    await expect(form.locator('input').first()).toHaveValue('Thursday 7pm')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      'highlight ' + i,
    ).toBeLessThanOrEqual(1)
  }
  await form.locator('.setup-actions .primary').click()
  await expect(tour.locator('strong')).toHaveText('Team draws')
  await form.locator('.setup-actions .primary').click()
  await expect(tour.locator('strong')).toHaveText('Match chat')
  await form.locator('.setup-actions .primary').click()
  await expect(tour.locator('strong')).toHaveText('Live stats')
  await page.getByRole('button', { name: 'Try saving the link' }).click()
  await page.getByRole('button', { name: 'Continue to invites' }).click()
  await expect(tour.locator('strong')).toHaveText('Season cups')
  expect(requests).toEqual([])
})

test('Spanish previews work without JavaScript and the playable demo only loads when opened', async ({
  page,
}) => {
  const raw = await readFile(new URL('es/index.html', folder), 'utf8')
  expect(raw).toContain('<html lang="es">')
  expect(raw).toContain('<title>Padel Riot · Una liga de pádel entre amigos</title>')
  expect(raw).toContain('property="og:description" content="Sortea las parejas')
  expect(raw).toContain('property="og:image" content="' + website + 'share-es.jpg"')
  expect(raw).toContain('hreflang="en" href="' + website + '"')
  expect(raw).toContain('Tan amigos.')
  expect(raw).toContain('https://cloud.padelriot.app/?lang=es#create')
  const errors = await staticSite(page)
  const modules: string[] = []
  page.on('request', (req) => {
    if (req.resourceType() === 'script') modules.push(new URL(req.url()).pathname)
  })
  await page.goto(website + 'es/')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', website + 'es/')
  await expect(page.locator('.lead .new-squad')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=es#create',
  )
  await expect(page.locator('h1').first()).toContainText('Tan amigos.')
  expect(modules.some((v) => v.includes('/Demo-'))).toBe(false)
  expect(modules.some((v) => v.includes('/es-'))).toBe(true)
  expect(modules.some((v) => /\/(?:fr|de|it|pt|da|sv|nl|fi)-/.test(v))).toBe(false)
  await page.locator('.lead a[href="#demo"]').click()
  await expect(page.getByRole('heading', { name: /Jugamos, Maya/ })).toBeVisible()
  expect(modules.some((v) => v.includes('/Demo-'))).toBe(true)
  expect(errors).toEqual([])
})
