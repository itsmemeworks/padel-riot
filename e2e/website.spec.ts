import { test, expect } from '@playwright/test'
import { staticSite } from './match-site'
import { version } from '../shared/release'
import { readFile, readdir } from 'node:fs/promises'
import { deployForBuild, upstream, website } from '../shared/source'

const folder = new URL('../build/website/', import.meta.url)
const html = new URL('index.html', folder)

for (const [path, question, rule, access, lang] of [
  ['#faq', 'Who can see our results?', /approved squad members/, /valid invite/, 'en'],
  ['es/#faq', '¿Quién puede ver nuestros resultados?', /aprobados/, /invitación válida/, 'es'],
] as const) {
  test(
    'the published FAQ covers real squads and links directly to contact and privacy · ' + lang,
    async ({ page }) => {
      const unexpected = await staticSite(page)
      await page.goto(website + path)
      const summary = page.locator('#faq summary').filter({ hasText: question })
      await summary.click()
      const answer = summary.locator('..').locator('p')
      await expect(answer).toContainText(rule, { timeout: 2000 })
      await expect(answer).toContainText(access)
      const join = page.locator('#faq details').first()
      await join.locator('summary').click()
      await expect(join.locator('p')).toContainText(lang === 'en' ? 'optional' : 'opcional', {
        timeout: 1500,
      })
      for (const hash of ['', '#contact']) {
        const link = page
          .locator('.site-foot a[href*="cloud.padelriot.app/about.html"]')
          .nth(hash ? 1 : 0)
        const url = new URL((await link.getAttribute('href'))!)
        expect(url.origin + url.pathname).toBe('https://cloud.padelriot.app/about.html')
        expect(url.hash).toBe(hash)
        expect(url.searchParams.get('lang') || 'en').toBe(lang)
      }
      expect(unexpected).toEqual([])
    },
  )
}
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
    'racket-on-dark.svg',
    'racket-on-light.svg',
    'share-en.jpg',
    'share-es.jpg',
    'wordmark-line-on-dark.svg',
    'wordmark-line-on-light.svg',
    'wordmark-stacked-on-dark.svg',
  ])
  const body = await readFile(html, 'utf8')
  expect(body).toContain("connect-src 'none'")
  expect(body).toContain(`<meta name="padel-riot-version" content="${version}">`)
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
  const footerDemo = page.locator('.site-foot .btn[href="#demo"]')
  if (await page.evaluate(() => matchMedia('(hover:hover)').matches)) {
    const ink = await footerDemo.evaluate((a) => getComputedStyle(a).color)
    await footerDemo.hover()
    await expect(footerDemo).toHaveCSS('color', ink, { timeout: 1000 })
    await page.evaluate(() => scrollTo(0, 0))
  }
  const github = nav.getByRole('link', { name: 'GitHub', exact: true })
  const host = nav.getByRole('link', { name: 'Open app', exact: true })
  await expect(page.locator('.splash')).not.toContainText(
    /£|Self-host|Cloudflare|Launch offer|Free beta/,
  )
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
  // WebKit can still report the desktop menu in the first frame after a resize.
  if (start.width <= 740) await menu.click()
  await nav.getByRole('link', { name: 'Pricing' }).click()
  await expect(page).toHaveURL(website + '#hosting')
  const choices = page.locator('#hosting')
  await expect(choices.getByText('Launch offer', { exact: true })).toBeVisible()
  await expect(choices.locator('.host-future')).toContainText('your first month is free')
  await expect(choices).not.toContainText(/\bbeta\b/i)
  await expect(choices.locator('.host-future')).toContainText('No automatic charges')
  await expect(choices.locator('.host-future')).toContainText('four on court')
  await expect(choices.locator('.self-choice')).toContainText('4–16 players')
  await expect(choices.locator('.self-choice')).toContainText('You manage updates and backups.')
  await choices.locator('.plan-examples summary').click()
  const examples = choices.locator('.plan-included a')
  await expect(examples).toHaveCount(16)
  for (const link of await examples.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href')!))) {
    if (!link.startsWith('#demo/')) {
      await choices.locator('.plan-included a[href="' + link + '"]').click()
      await expect(page.locator(link)).toBeVisible()
    }
  }
  await examples.filter({ hasText: 'Team draws' }).click()
  await expect(page.locator('.draw-switch #teams')).toHaveAttribute('aria-pressed', 'true')
  await examples.filter({ hasText: 'Fair rotation' }).click()
  await expect(page.locator('.draw-switch #teams')).toHaveAttribute('aria-pressed', 'false')
  await choices.locator('.plan-more summary').click()
  const comparison = choices.locator('.plan-comparison')
  await expect(comparison.locator('tbody tr')).toHaveCount(7)
  await expect(comparison).toContainText('Private support and replies in the app')
  await expect(comparison).toContainText('One squad per installation')
  await expect(comparison).toContainText('across linked squads')
  await comparison.getByRole('button', { name: 'Match features' }).click()
  await expect(comparison.locator('tbody tr')).toHaveCount(13)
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
  for (const name of ['Preview squad', 'Try saving the link', 'Continue to invites'])
    await page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Simulate an invite' })).toBeVisible()
  await expect(page.getByText('Finish setting up', { exact: true })).toBeVisible()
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

test('early poll taps survive a slow Spanish download without duplicating votes', async ({ page }) => {
  const errors = await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let resume!: () => void
  const delayed = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route('**/assets/es-*.js', async (request) => {
    await delayed
    await request.fallback()
  })
  const grid = page.locator('.weekend-grid')
  try {
    await page.goto(website + 'es/#find-time', { waitUntil: 'commit' })
    const inputs = grid.getByRole('checkbox')
    await expect(inputs).toHaveCount(9)
    await expect(page.locator('.paper-options [role=switch]')).toBeDisabled()
    await inputs.nth(8).check()
    await inputs.nth(1).check()
    await inputs.nth(1).uncheck()
    await inputs.nth(2).focus()
    await page.keyboard.press('Space')
    const friday = grid.locator('.early-slot').nth(2)
    await expect(friday.locator('span:visible')).toHaveText('4')
    await expect(grid.locator('input:checked')).toHaveCount(2)
    expect(await grid.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  } finally {
    resume()
  }
  const cells = grid.getByRole('button')
  await expect(cells).toHaveCount(9)
  await expect(grid.locator('[aria-pressed=true]')).toHaveCount(2)
  await expect(cells.nth(8)).toHaveAttribute('aria-pressed', 'true')
  await expect(cells.nth(2)).toBeFocused()
  await expect(cells.nth(2)).toBeInViewport()
  await expect(cells.nth(2)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.weekend-result')).toHaveAttribute('data-ready', 'true')
  await expect(page.locator('.paper-options [role=switch]')).toBeEnabled()
  await cells.nth(2).click()
  await expect(cells.nth(2)).toHaveText('3')
  await page.locator('.weekend-reset').click()
  await expect(grid.locator('[aria-pressed=true]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('the homepage lets a visitor make four before opening the full poll', async ({ page }) => {
  const errors = await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website)
  const nav = page.locator('.site-nav')
  if (page.viewportSize()!.width <= 740) await nav.getByRole('button', { name: 'Navigation' }).click()
  await nav.getByRole('link', { name: 'Find a time', exact: true }).click()
  const poll = page.locator('#find-time')
  await expect(poll).toBeInViewport()
  const cells = poll.locator('.weekend-grid button')
  await expect(cells).toHaveCount(9)
  const fri = cells.nth(2)
  await expect(fri).toHaveAccessibleName('Friday · Evening · 3 available')
  await expect(fri).toHaveAttribute('aria-pressed', 'false')
  await fri.focus()
  await page.keyboard.press('Space')
  await expect(fri).toHaveAttribute('aria-pressed', 'true')
  await expect(fri).toHaveAccessibleName('Friday · Evening · 4 available')
  const result = poll.getByRole('status')
  await expect(result).toContainText('Finn, Jay, Ruby, You')
  await expect(result.locator('.avatar')).toHaveCount(4)
  await expect(result.locator('.burst')).toHaveCount(0)
  await cells.nth(8).click()
  await expect(result).toContainText('1 available')
  await expect(result.locator('.avatar')).toHaveCount(1)
  await expect(fri).toHaveAttribute('aria-pressed', 'true')
  await cells.nth(8).click()
  await expect(result).toContainText('0 available')
  await poll.getByRole('button', { name: 'Reset poll' }).click()
  await expect(result.locator('.avatar')).toHaveCount(3)
  await expect(fri).toHaveAttribute('aria-pressed', 'false')
  await poll.locator('a[href="#demo/find"]').click()
  await expect(page.getByRole('heading', { name: 'Find a game', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start poll' })).toBeVisible()
  expect(errors).toEqual([])
})

test('the homepage uses the real scorecard and keeps the privacy choice on the way into the demo', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '#match-day')
  const day = page.locator('#match-day')
  const card = day.locator('.paper-card img')
  await expect(card).toBeVisible()
  await expect(card).toHaveAttribute('alt', /Maya & Ruby vs Zoe & Liv/)
  await expect.poll(() => card.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080)
  await day.getByRole('button', { name: 'Night', exact: true }).click()
  await expect(card).toBeVisible()
  await day.getByRole('switch', { name: 'Names and avatars' }).click()
  await expect(card).toHaveAttribute('alt', /A1 & A2 vs B1 & B2/)
  await day.getByRole('link', { name: 'Share card' }).click()
  await expect(page.locator('.card-art img')).toHaveAttribute('alt', /A1 & A2 vs B1 & B2/)
  await expect(page.getByRole('button', { name: 'Night', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('switch', { name: 'Names and avatars' })).not.toBeChecked()
  await page.getByRole('switch', { name: 'Names and avatars' }).click()
  await expect(page.locator('.card-art img')).toHaveAttribute('alt', /Maya & Ruby vs Zoe & Liv/)
  expect(errors).toEqual([])
})

test('match-day links open working local examples, including early chat and a fresh rematch', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const routes = [
    ['book', '.import-steps'],
    ['chat/next', '.compose'],
    ['match/review', '.conversation'],
    ['matches/results', '.archive-field'],
    ['rematch/demo-95', '.booking-page'],
  ] as const
  for (const [link, target] of routes) {
    await page.goto(website + '#match-day')
    await page.locator('#match-day .proof-steps summary').click()
    await page.locator('#match-day a[href="#demo/' + link + '"]').click()
    await expect(page.locator(target).first()).toBeVisible()
    await expect(page).toHaveURL(website + '#demo/' + link)
  }
  expect(errors).toEqual([])
})

test('a first player selection survives a slow language download with the correct profile', async ({
  page,
}) => {
  const errors = await staticSite(page)
  let resume!: () => void
  const delayed = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route('**/assets/es-*.js', async (request) => {
    await delayed
    await request.fallback()
  })
  const replay = page.locator('#replay')
  const finn = replay.locator('.sprint-follow[aria-label*="Finn"]')
  try {
    await page.goto(website + 'es/#replay', { waitUntil: 'commit' })
    await expect(replay.locator('input.sprint-follow').first()).toBeVisible()
    await replay.locator('.sprint-follow[aria-label*="Ruby"]').click()
    await finn.click()
    await expect(finn).toBeChecked()
    await expect(replay.locator('.replay-profile a')).toBeHidden()
  } finally {
    resume()
  }
  await expect(replay.locator('button.sprint-follow').first()).toBeVisible()
  await expect(page.locator('.weekend-grid')).toHaveCount(0)
  await expect(replay.locator('.replay-profile a')).toHaveAttribute('href', '#demo/player/p1')
  await expect(finn).toHaveAttribute('aria-pressed', 'true')
  await expect(finn).toBeInViewport()
  await expect(replay.locator('.replay-profile b')).toHaveText('9 / 11')
  await replay.locator('.sprint-follow[aria-label*="Maya"]').click()
  await expect(replay.locator('.replay-profile a')).toHaveAttribute('href', '#demo/player/p0')
  expect(errors).toEqual([])
})

test('scrubbing the static replay before scripts arrive keeps the match and keyboard focus', async ({
  page,
}) => {
  const errors = await staticSite(page)
  let resume!: () => void
  const delayed = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route('**/assets/site-*.js', async (request) => {
    await delayed
    await request.fallback()
  })
  const replay = page.locator('#replay')
  const slider = replay.getByRole('slider')
  try {
    await page.goto(website + '#replay', { waitUntil: 'commit' })
    await replay.getByRole('radio', { name: 'Follow Finn' }).click()
    await slider.press('ArrowLeft')
    await slider.press('ArrowLeft')
    await expect(slider).toHaveValue('94')
  } finally {
    resume()
  }
  await expect(replay.getByRole('button', { name: 'Follow Finn' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(slider).toBeFocused()
  await expect(slider).toHaveValue('94')
  await expect(replay.locator('.race-meta')).toContainText('Match 94 of 96')
  await page.keyboard.press('ArrowRight')
  await expect(replay.locator('.race-meta')).toContainText('Match 95 of 96')
  expect(errors).toEqual([])
})

test('the replay links the selected player to the tie-breaks behind their win rate', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '#replay')
  const replay = page.locator('#replay')
  await replay.getByRole('button', { name: 'Follow Finn', exact: true }).click()
  const spotlight = replay.locator('.replay-profile')
  const link = spotlight.getByRole('link')
  await expect(link).toHaveAttribute('href', '#demo/player/p1')
  const wins = await spotlight.locator('b').innerText()
  const rate = await spotlight.locator('strong').innerText()
  expect(wins).toMatch(/^\d+ \/ \d+$/)
  expect(rate).toMatch(/^\d+%$/)
  await link.click()
  const tie = page.getByRole('button', { name: /Tie-breaks won/ })
  await expect(tie).toContainText(wins)
  await expect(tie).toContainText(rate)
  await tie.click()
  await expect(page.locator('.split-results .result').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('new samples fit in every supported language with the demo and live APIs idle', async ({
  page,
}, info) => {
  const errors = await staticSite(page)
  test.setTimeout(125000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const js: string[] = []
  page.on('request', (r) => {
    if (r.resourceType() === 'script') js.push(r.url())
  })
  for (const lang of ['en', 'es', 'fr', 'de', 'it', 'nl', 'pt', 'sv', 'da', 'fi']) {
    await page.goto(website + '?lang=' + lang + '#find-time')
    await page.locator('#find-time .weekend-grid button').nth(2).click()
    await expect(page.locator('.weekend-result')).toHaveAttribute('data-ready', 'true')
    await page.evaluate(() => document.fonts.ready)
    for (const sample of ['find-time', 'replay', 'targets']) {
      // These examples now open on demand. Measure each one while it is mounted.
      if (sample !== 'find-time')
        await page.evaluate((id) => {
          location.hash = id
        }, sample)
      await page.locator('#' + sample).waitFor()
      for (const width of info.project.name === 'mobile' ? [320, 375, 430] : [743, 955, 1215, 1440]) {
        await page.setViewportSize({ width, height: 850 })
        // WebKit can report the old inner width during the first layout. As in
        // the hero check, measure after paint and assert the requested size too.
        const issues = await page.evaluate(async (width) => {
          await document.fonts.ready
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
          const check =
            '.site-nav, .site-header, .time-sample, .time-sample .sell, .weekend, .weekend-grid, .weekend-grid button, .match-proof, .match-print, .match-steps, .paper-options, .badge-challenge, .challenge-worthy, .challenge-vote button, .stats-trail a, .challenge-caption, .replay-profile, .replay-profile .btn'
          const viewport = { inner: innerWidth, document: document.documentElement.clientWidth }
          const overflow = [...document.querySelectorAll<HTMLElement>(check)]
            .map((el) => ({
              name: el.className,
              right: el.getBoundingClientRect().right,
              extra: el.scrollWidth - el.clientWidth,
            }))
            .filter((el) => el.extra > 2 || el.right > Math.min(width, innerWidth) + 1)
          return { viewport, overflow }
        }, width)
        expect(issues, sample + ' · ' + lang + ' · ' + width).toEqual({
          viewport: { inner: width, document: width },
          overflow: [],
        })
        if (width === 320) {
          // A slower first load may show a wider fallback face until Anton arrives.
          const wide = await page.addStyleTag({
            content: '.site-nav .top-open { letter-spacing: .035em }',
          })
          const crowded = await page.locator('.public-nav').evaluate((nav) => {
            const tools = [
              ...nav.querySelectorAll('.brand,.language-control,.site-git,.top-open,.hamburger'),
            ]
            return tools.some((el, i) => {
              const b = el.getBoundingClientRect()
              return (
                b.left < 0 ||
                b.right > innerWidth + 1 ||
                (i > 0 && tools[i - 1].getBoundingClientRect().right > b.left + 1)
              )
            })
          })
          await wide.evaluate((el) => el.parentNode?.removeChild(el))
          expect(crowded, lang + ' · compact navigation with fallback fonts').toBe(false)
        }
      }
    }
  }
  expect(js.some((url) => url.includes('/Demo-'))).toBe(false)
  expect(errors).toEqual([])
})

test('the website lets visitors try both outcomes and go straight to all the real badges', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website)
  await page.locator('.site-foot a[href="#targets"]').click()
  const card = page.locator('.badge-challenge')
  await expect(card.locator('.challenge-count')).toContainText('14 / 15')
  await card.getByRole('button', { name: 'Liv', exact: true }).click()
  await expect(card.getByRole('status')).toContainText('Liv wins')
  await expect(card.locator('.challenge-count')).toContainText('14 / 15')
  await card.getByRole('button', { name: 'Maya', exact: true }).click()
  await expect(card.getByRole('status')).toContainText('Badge unlocked')
  await expect(card.locator('.challenge-count')).toContainText('15 / 15')
  await card.getByRole('link', { name: 'Explore all 70 badges' }).click()
  await expect(page.locator('.badge-box')).toHaveCount(70)
  // A website prediction must never mutate the example's source matches.
  const next = page
    .locator('.badge-box')
    .filter({ hasText: 'Rent free' })
    .filter({ hasNotText: 'Still' })
  await expect(next).toContainText(/14\s*\/\s*15/)
  expect(errors).toEqual([])
})

test('the standalone website ships only scripts the public demo can reach', async () => {
  const assets = new URL('assets/', folder)
  const scripts = (await readdir(assets)).filter((file) => file.endsWith('.js'))
  const contents = await Promise.all(scripts.map((file) => readFile(new URL(file, assets), 'utf8')))
  contents.push(await readFile(html, 'utf8'), await readFile(new URL('es/index.html', folder), 'utf8'))
  expect(
    scripts.filter((name, i) => !contents.some((body, j) => i !== j && body.includes(name))),
  ).toEqual([])
})

test('Cloud plan distinguishes player count from storage and protected results', async ({ page }) => {
  await staticSite(page)
  await page.goto(website + '#hosting')
  const plan = page.locator('.host-future')
  await expect(plan).toContainText(/16 MB.*90%.*photos.*chat.*imports.*scores/i, { timeout: 2500 })
})

test('friends see the three steps before the demos', async ({ page }) => {
  await staticSite(page)
  await page.goto(website)
  const guide = page.locator('.lead .join-guide li')
  await expect(guide).toHaveCount(3, { timeout: 1600 })
  await expect(guide).toHaveText([/Open your invite/, /Pick a name/, /organiser/])
  await expect(guide.last()).toBeInViewport()
})
test('feature and hosting surfaces follow the Night palette', async ({ page }) => {
  await staticSite(page)
  for (const [id, selector] of [
    ['hosting', '.self-choice'],
    ['picks', '.pick-box'],
    ['find-time', '.weekend'],
    ['match-day', '.match-proof'],
  ]) {
    await page.goto(website + '#' + id)
    const bg = await page
      .locator(selector)
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundColor)
    expect.soft(['rgb(12, 18, 64)', 'rgb(22, 30, 80)', 'rgb(34, 44, 91)'], selector).toContain(bg)
  }
})
