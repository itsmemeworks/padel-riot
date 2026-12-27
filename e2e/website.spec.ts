import { test, expect, type Page } from '@playwright/test'
import { flat, staticSite } from './match-site'
import { version } from '../shared/release'
import { readFile, readdir } from 'node:fs/promises'
import { currencyOf, passPrices } from '../shared/hosting'
import { pagePath, siteLanguages } from '../shared/pages'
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
      const join = page
        .locator('#faq details')
        .filter({ hasText: lang === 'en' ? 'Do we all need to install' : '¿Hay que instalar' })
      await join.locator('summary').click()
      await expect(join.locator('p')).toContainText(lang === 'en' ? 'optional' : 'opcional', {
        timeout: 1500,
      })
      for (const hash of ['', '#contact']) {
        const link = page
          .locator('.rw-foot-links a[href*="cloud.padelriot.app/about.html"]')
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
    'da',
    'de',
    'es',
    'favicon.ico',
    'favicon.svg',
    'fi',
    'fonts',
    'fr',
    'icon-192.png',
    'icon-512.png',
    'index.html',
    'it',
    'llms.txt',
    'logo.svg',
    'nl',
    'pt',
    'racket-on-dark.svg',
    'racket-on-light.svg',
    'share-da.jpg',
    'share-de.jpg',
    'share-en.jpg',
    'share-es.jpg',
    'share-fi.jpg',
    'share-fr.jpg',
    'share-it.jpg',
    'share-nl.jpg',
    'share-pt.jpg',
    'share-sv.jpg',
    'sv',
    'touch.png',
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
    /^https:\/\/padelriot\.app\/share-en\.jpg\?v=[0-9a-f]{8}$/,
  )
  await expect(page).toHaveTitle('Padel Riot · Your own padel league')
  await expect(page.locator('a[href="#app"],a[href="#create"]')).toHaveCount(0)
  const nav = page.locator('.public-nav')
  // Every Start free leads to naming your squad, and that one leads to Cloud.
  await expect(nav.locator('.rw-start')).toHaveAttribute('href', '#hosting')
  await expect(page.locator('[data-scene=top] .new-squad')).toHaveAttribute('href', '#hosting')
  await expect(page.locator('[data-scene=faq] .new-squad')).toHaveAttribute('href', '#hosting')
  const menu = nav.getByRole('button', { name: 'Navigation' })
  const small = await menu.isVisible()
  if (small) await menu.click()
  // The links live in the bar or in the menu, whichever has room for them.
  const links = small ? nav.locator('.rw-menu') : nav
  await expect(links.getByRole('link', { name: 'Sign in' }).first()).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/',
  )
  await expect(links.getByRole('link', { name: 'How it works' }).first()).toHaveAttribute(
    'href',
    '#find-time',
  )
  // The code is for people who go looking for it.
  await expect(nav.locator(`a[href^="${upstream}"]`)).toHaveCount(0)
  await expect(
    page.locator('.rw-foot-links').getByRole('link', { name: 'Source code' }),
  ).toHaveAttribute('href', upstream)
  // Something on the page leads to every part of it.
  const missed = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main [data-scene]')]
      .map((scene) => '#' + scene.dataset.scene)
      .filter((to) => !document.querySelector(`:is(.public-nav, main) a[href="${to}"]`)),
  )
  expect(missed).toEqual([])
  // The price is on the page and in the footer. The bar at the top is for the app.
  await expect(nav.getByRole('link', { name: 'Pricing', includeHidden: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Sound/ })).toHaveCount(0)
  if (small) await page.keyboard.press('Escape')
  await page.locator('[data-scene=faq] .rw-row .new-squad').click()
  await expect(page).toHaveURL(website + '#hosting')
  const plans = page.locator('[data-scene=hosting]')
  await expect(plans).toBeInViewport()
  await expect(plans.getByRole('heading')).toHaveText('First month free.')
  await expect(plans.locator('.rw-offer')).toContainText('£1.49 per player a month')
  await expect(plans.locator('.rw-offer')).toContainText('four on court')
  await expect(plans.locator('.rw-offer')).toContainText('No card needed')
  // One thing to do. Running it yourself is a small link to a page of its own.
  await expect(plans.locator('.rw-btn')).toHaveCount(1)
  await expect(plans.locator('.rw-btn')).toHaveAttribute('href', 'https://cloud.padelriot.app/#create')
  const own = plans.getByRole('link', { name: 'Or host it yourself' })
  await expect(own).toHaveAttribute('href', '#install')
  // Until the apps are out, the store buttons say so and go nowhere.
  await expect(page.locator('a[href*="apps.apple.com"],a[href*="play.google.com"]')).toHaveCount(0)
  const choices = page.locator('[data-scene=faq]')
  const examples = choices.locator('.rw-included a')
  await expect(examples).toHaveCount(16)
  for (const link of await examples.evaluateAll((all) => all.map((a) => a.getAttribute('href')!)))
    if (!link.startsWith('#demo/')) await expect(page.locator(link), link).toHaveCount(1)
  // None of the instructions are on this page.
  await expect(page.locator('main a[href^="#install/"]')).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText('Cloudflare account')
  await own.click()
  await expect(page).toHaveURL(website + '#install')
  // The way back to the easy version comes before any of the steps.
  await expect(page.locator('main').getByRole('link').first()).toHaveAttribute('href', '#hosting')
  const comparison = page.locator('.su-compare')
  await expect(comparison.locator('tbody tr')).toHaveCount(7)
  await expect(comparison).toContainText('We look after it. Keep every match and all your stats.')
  await expect(comparison).toContainText('You set the limit')
  await expect(comparison).not.toContainText(/16 MB|90%/)
  await expect(comparison.getByRole('row', { name: /^Cost/ })).toContainText(
    /First month free, then £1\.49 per player a month.*Free\. Your hosting provider may charge/,
  )
  const community = page.locator('.su-extras a[href$="/discussions/5"]')
  await expect(community).toHaveAttribute('href', upstream + '/discussions/5')
  await expect(community).toHaveAttribute('rel', 'noreferrer')
  // Side by side where there's room. A phone shows one and switches.
  const other = page.getByRole('link', { name: 'On Cloudflare' })
  if (await other.isVisible()) await other.click()
  await expect(page.locator('[data-way=cloudflare]')).toBeVisible()
  const code = page.getByLabel('Your private setup code', { exact: true })
  await expect(code).toHaveAttribute('type', 'password')
  await expect(code).toHaveValue(/.{24,}/)
  const deploy = page.getByRole('link', { name: 'Deploy to Cloudflare' })
  const practice = page.locator('[data-way=cloudflare]').getByRole('link', { name: 'Practise first' })
  const original = await code.inputValue()
  await page.getByRole('button', { name: 'Show code' }).click()
  await expect(code).toHaveValue(original)
  const step = (name: string) => page.getByRole('button', { name })
  await step('Make a private copy').click()
  await expect(deploy).toHaveAttribute('href', deployForBuild())
  await expect(deploy).toHaveAttribute('rel', 'noreferrer')
  await step('Fill in the form').click()
  await expect(page.locator('.su-form')).toContainText('RIOT_SETUP_CODE')
  await step('Open your new address').click()
  await practice.click()
  await expect(page.getByText('Practice run', { exact: true })).toBeVisible()
  await expect(code).toHaveCount(0)
  await expect(page).toHaveURL(website + '#install/practice')
  await page.getByRole('link', { name: 'Back · Start a squad', exact: true }).click()
  await expect(page).toHaveURL(website + '#install/cloudflare')
  await step('Save your setup code').click()
  await expect(code).toHaveAttribute('type', 'password')
  await expect(code).toHaveValue(original)
  await step('Open your new address').click()
  await practice.click()
  for (const name of ['Preview squad', 'Try saving the link', 'Continue to invites'])
    await page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Simulate an invite' })).toBeVisible()
  await expect(page.getByText('Finish setting up', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Exit', exact: true })).toHaveAttribute(
    'href',
    '#install/cloudflare',
  )
  await page.getByRole('link', { name: 'Back to setup', exact: true }).click()
  await practice.click()
  await page.goBack()
  await step('Save your setup code').click()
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
  await expect(page.locator('#numbers')).toBeInViewport()
  await page.goto(website + '#install/cloudflare')
  await expect(code).not.toHaveValue(original)
  await expect(code).toHaveAttribute('type', 'password')
  expect(requests).toEqual([])
  expect(errors).toEqual([])
})

for (const trigger of ['tap', 'Enter']) {
  test(
    'the static website sends a private squad name with ' + trigger + ' before the app loads',
    async ({ page }) => {
      const unexpected = await staticSite(page)
      await page.route('**/assets/*.js', (route) => route.abort())
      await page.route('https://cloud.padelriot.app/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: 'Setup' }),
      )
      await page.goto(website + 'es/#hosting')
      const name = "Pádel d'Ana & Tom"
      const input = page.locator('.rw-name input')
      await input.fill(name)
      if (trigger === 'tap') await page.locator('.rw-name a').click()
      else await input.press('Enter')
      await expect(page).toHaveURL(
        /^https:\/\/cloud\.padelriot\.app\/\?lang=es#create\?squad=[a-zA-Z0-9_-]{342}$/,
      )
      expect(unexpected).toEqual([])
    },
  )
}

test('a name entered before the translated court loads survives the handoff', async ({ page }) => {
  await staticSite(page)
  await flat(page)
  let resume!: () => void
  const queued = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route('**/assets/*.js', async (route) => {
    await queued
    await route.fallback()
  })
  const name = 'Ässä ' + 'P'.repeat(37)
  const field = page.locator('.rw-name input')
  await page.goto(website + 'fi/#hosting', { waitUntil: 'commit' })
  try {
    await field.fill(name)
  } finally {
    resume()
  }
  await expect(page.locator('.rw-name a')).toHaveAttribute(
    'href',
    /^https:\/\/cloud\.padelriot\.app\/\?lang=fi#create\?squad=[a-zA-Z0-9_-]{342}$/,
  )
  await expect(field).toHaveValue(name)
  await page.reload()
  await expect(page.locator('.rw-name a')).toHaveAttribute('href', /#create\?squad=/)
  await expect(field).toHaveValue(name)
})

for (const gesture of ['copy', 'press']) {
  test('keep a prepared Cloud link during court startup · ' + gesture, async ({ page }) => {
    await staticSite(page)
    await flat(page)
    let resume!: () => void
    const queued = new Promise<void>((r) => {
      resume = r
    })
    await page.route('**/assets/*.js', async (r) => {
      await queued
      await r.fallback()
    })
    await page.route('https://cloud.padelriot.app/**', (r) =>
      r.fulfill({ contentType: 'text/html', body: 'Setup' }),
    )
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(website + 'da/#hosting', { waitUntil: 'commit' })
    const input = page.locator('.rw-name input')
    const link = page.locator('.rw-name a')
    await input.fill('Søren & venner – 2:1')
    await expect(link).toHaveAttribute('href', /#create\?squad=/)
    // Observe the very first button after replacement. A retrying locator
    // alone can miss a brief reset to the generic onboarding link.
    await link.evaluate((a) => {
      const before = a
      const observer = new MutationObserver(() => {
        const after = document.querySelector<HTMLAnchorElement>('.rw-name a')
        if (after && before !== after) {
          document.documentElement.dataset.prepared = String(after.hash.startsWith('#create?squad='))
          observer.disconnect()
        }
      })
      observer.observe(document.documentElement, { childList: true, subtree: true })
    })
    if (gesture === 'press') {
      await link.hover()
      await page.mouse.down()
    }
    resume()
    if (gesture === 'copy') {
      await expect(page.locator('html')).toHaveAttribute('data-prepared', 'true')
    } else {
      await page.waitForLoadState('load')
      await page.mouse.up()
      await expect(page).toHaveURL(
        /^https:\/\/cloud\.padelriot\.app\/\?lang=da#create\?squad=[a-zA-Z0-9_-]{342}$/,
      )
    }
  })
}

test('naming a squad is the way in, and the name goes along to Cloud', async ({ page }) => {
  const errors = await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website)
  await page.locator('[data-scene=top]').getByRole('link', { name: 'Start free' }).click()
  await expect(page).toHaveURL(website + '#hosting')
  const offer = page.locator('[data-scene=hosting]')
  const start = offer.getByRole('link', { name: 'Start free' })
  const name = offer.getByLabel('Squad name')
  await expect(name).toBeInViewport()
  // Ready to type with a real keyboard. A phone's would cover the offer, so it waits for a tap.
  const keys = await page.evaluate(() => matchMedia('(pointer: fine)').matches)
  if (keys) await expect(name).toBeFocused()
  else await expect(name).not.toBeFocused()
  // Pressed again from the bar, it goes to the field.
  await name.blur()
  await page.locator('.public-nav .rw-start').click()
  await expect(name).toBeFocused()
  const cloud = 'https://cloud.padelriot.app/'
  await expect(start).toHaveAttribute('href', cloud + '#create')
  await name.fill('  Nets & Lobs ')
  const named = /^https:\/\/cloud\.padelriot\.app\/#create\?squad=[a-zA-Z0-9_-]{342}$/
  await expect(start).toHaveAttribute('href', named)
  expect((await start.getAttribute('href'))?.split('#')[0]).toBe(cloud)
  await expect(start).toBeInViewport()
  // A keyboard covers half a phone, so the headline makes way for the court.
  if (keys) await expect(offer.locator('h2')).toBeVisible()
  else await expect(offer.locator('h2')).toBeHidden()
  await name.blur()
  await expect(offer.locator('h2')).toBeVisible()
  // The name is still there after a look at the hard way.
  await page.goto(website + '#install')
  await page.getByRole('banner').getByRole('link', { name: 'Let us run it' }).click()
  await expect(page).toHaveURL(website + '#hosting')
  await expect(offer).toBeInViewport()
  await expect(offer.getByLabel('Squad name')).toHaveValue('  Nets & Lobs ')
  expect(
    await page.evaluate(() =>
      [localStorage, sessionStorage].some((s) => JSON.stringify(s).includes('Lobs')),
    ),
  ).toBe(false)
  await page.route(cloud + '**', (route) => route.fulfill({ contentType: 'text/html', body: 'Cloud' }))
  await offer.getByLabel('Squad name').press('Enter')
  await expect(page).toHaveURL(named)
  expect(errors).toEqual([])
})

test('running it yourself is coached step by step, on your own server or Cloudflare', async ({
  page,
}) => {
  await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(website + '#install')
  const ways = page.getByRole('navigation', { name: 'Where will it live?' }).getByRole('link')
  const own = page.locator('[data-way=github]')
  const cloudflare = page.locator('[data-way=cloudflare]')
  await expect(own).toBeVisible()
  await expect(own.getByRole('heading', { level: 2 })).toHaveText('On your own server')
  // Both at once where there's room. A phone has a switch instead.
  const oneAtATime = await page.evaluate(() => innerWidth <= 900)
  if (oneAtATime) {
    await expect(ways.first()).toContainText('On your own server')
    await expect(ways.first()).toHaveAttribute('aria-current', 'page')
    await expect(cloudflare).toBeHidden()
  } else {
    await expect(ways).toHaveCount(0)
    await expect(cloudflare).toBeVisible()
    const [left, right] = [await own.boundingBox(), await cloudflare.boundingBox()]
    expect(left!.x + left!.width).toBeLessThan(right!.x)
    const heads = page.locator('.su-steps > li:first-child')
    expect((await heads.first().boundingBox())!.y).toBe((await heads.last().boundingBox())!.y)
  }
  await expect(page.locator('.su-cloud')).toContainText('First month free')
  await expect(page.locator('.su-cloud')).toHaveAttribute('href', '#hosting')
  // The court belongs to the version we run.
  await expect(page.locator('.su canvas')).toHaveCount(0)
  // Every step says what it takes before anyone starts.
  await expect(own.locator('.su-head small')).toHaveCount(3)
  await expect(page.locator('.su-after')).toContainText('keep the backups')
  const next = own.getByRole('button', { name: 'Done. Next step' })
  const code = own.locator('.su-commands code')
  await expect(code).toContainText('git clone ' + upstream + '.git')
  await next.click()
  await expect(own.getByRole('button', { name: 'Choose your address' })).toBeFocused()
  const address = page.getByLabel('A web address you own')
  await address.fill('not an address; rm')
  await expect(page.getByText('Just the name, like padel.example.org')).toBeVisible()
  await expect(code).toContainText('RIOT_ORIGIN=https://padel.example.org')
  await address.fill('https://Padel.Example.com/')
  await expect(code).toContainText('RIOT_ORIGIN=https://padel.example.com')
  await next.click()
  await expect(code).toContainText('npm run setup')
  await next.click()
  await expect(code).toContainText('padel.example.com {')
  await own.getByRole('link', { name: 'Practise first' }).click()
  await page.getByRole('link', { name: 'Back · Start a squad', exact: true }).click()
  await expect(page).toHaveURL(website + '#install')
  // The other way keeps its own place.
  if (oneAtATime) {
    await ways.nth(1).click()
    await expect(page).toHaveURL(website + '#install/cloudflare')
    await expect(own).toBeHidden()
  }
  await expect(cloudflare).toBeVisible()
  await expect(cloudflare.locator('[data-done]')).toHaveCount(0)
  if (oneAtATime) await ways.first().click()
  await expect(own.locator('[data-done]')).toHaveCount(3)
  await own.getByRole('button', { name: 'It’s up and running' }).click()
  const title = page.getByRole('heading', { level: 1 })
  await expect(title).toHaveText('It’s up and running')
  await expect(title).toBeFocused()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0)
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
  const rivals = page.locator('[data-scene=numbers]')
  const chosen = rivals.locator('.rw-d-eight [aria-pressed=true]')
  const title = (name: string) => name[0].toUpperCase() + name.slice(1)
  for (const link of links) {
    const [, mode, left, right] = new URL(link).hash.split('/')
    await page.goto(link)
    await expect(chosen).toHaveCount(2)
    for (const name of [left, right])
      await expect(rivals.getByRole('button', { name: title(name), exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
    await expect(
      rivals.getByRole('button', { name: mode === 'partners' ? 'Together' : 'Against', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(rivals.locator('.rw-feat')).toBeInViewport()
    await rivals.getByRole('button', { name: 'Share pair' }).click()
    await expect(rivals.getByLabel('Text to share')).toHaveValue(link)
  }
  await page.goto(website + '#numbers/rivals/maya/finn')
  await rivals.getByRole('button', { name: 'Together', exact: true }).click()
  await expect(page).toHaveURL(website + '#numbers/partners/maya/finn')
  await page.reload()
  await expect(rivals.locator('.rw-d-exchange')).toContainText('I thought you meant the point.')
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
  await page.locator('[data-scene=faq] .rw-row .new-squad').click()
  await expect(page).toHaveURL(website + '#hosting')
  await page.getByRole('link', { name: 'Or host it yourself' }).click()
  await expect(page.locator('.su-compare')).toContainText('Your hosting provider may charge')
  await page.getByRole('link', { name: 'On Cloudflare' }).click()
  await page.getByRole('button', { name: 'Open your new address' }).click()
  await page.getByRole('link', { name: 'Practise first' }).click()
  const tour = page.locator('.feature-tour')
  const form = page.locator('form.door-flow')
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
  await form.getByRole('button', { name: 'Preview squad', exact: true }).click()
  await expect(tour.locator('strong')).toHaveText('Live stats')
  await page.getByRole('button', { name: 'Try saving the link' }).click()
  await page.getByRole('button', { name: 'Continue to invites' }).click()
  await expect(tour.locator('strong')).toHaveText('Season cups')
  expect(requests).toEqual([])
})

test('every language can be found, shared and quoted in its own words', async ({ page }) => {
  await page.route('**/*', (r) => r.abort())
  const seen = new Set<string>()
  for (const lang of siteLanguages) {
    const address = website + pagePath(lang)
    const html = await readFile(new URL(pagePath(lang) + 'index.html', folder), 'utf8')
    const head = await page.evaluate((source) => {
      const doc = new DOMParser().parseFromString(source, 'text/html')
      const attr = (query: string, name: string) => doc.querySelector(query)?.getAttribute(name) ?? ''
      const text = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
      return {
        lang: doc.documentElement.lang,
        title: doc.title,
        heading: text(doc.querySelector('h1')),
        words: text(doc.getElementById('root')),
        description: attr('meta[name=description]', 'content'),
        canonical: attr('link[rel=canonical]', 'href'),
        alternates: Array.from(doc.querySelectorAll('link[hreflang]'), (el) => [
          el.getAttribute('hreflang'),
          el.getAttribute('href'),
        ]),
        icons: Array.from(doc.querySelectorAll('link[rel$=icon]'), (el) => el.getAttribute('href')!),
        meta: Object.fromEntries(
          Array.from(doc.querySelectorAll('meta[property],meta[name]'), (el) => [
            el.getAttribute('property') || el.getAttribute('name')!,
            el.getAttribute('content')!,
          ]),
        ),
        data: JSON.parse(text(doc.querySelector('script[type="application/ld+json"]'))),
        questions: Array.from(doc.querySelectorAll('.rw-faq details'), (el) => [
          text(el.querySelector('summary')),
          text(el.querySelector('p')),
        ]),
      }
    }, html)
    expect(head.lang).toMatch(new RegExp('^' + lang))
    // The tab, the search result and the link card all repeat the page's own headline.
    expect(head.title.toLowerCase()).toBe(
      'padel riot · ' + head.heading.toLowerCase().replace(/\.$/, ''),
    )
    expect(head.description.length).toBeGreaterThan(70)
    expect(head.description.length).toBeLessThan(160)
    expect(head.canonical).toBe(address)
    expect(head.alternates).toEqual([
      ...siteLanguages.map((code) => [code, website + pagePath(code)]),
      ['x-default', website],
    ])
    for (const file of head.icons) await readFile(new URL('.' + file, folder))
    expect(head.icons).toContain('/favicon.ico')
    expect(head.meta['og:title']).toBe(head.title)
    expect(head.meta['og:description']).toBe(head.description)
    expect(head.meta['og:url']).toBe(address)
    expect(head.meta['og:image']).toContain(website + `share-${lang}.jpg?v=`)
    expect(head.meta['twitter:image']).toBe(head.meta['og:image'])
    expect(head.meta['og:image:alt'].toLowerCase()).toContain(head.heading.toLowerCase())
    expect(head.meta.robots).not.toContain('noindex')
    const card = await readFile(new URL(`share-${lang}.jpg`, folder))
    expect(card.length).toBeLessThan(300_000)
    seen.add(head.title).add(head.meta['og:image'])
    // Machines are told only what the page says.
    const [, , app, faq] = head.data['@graph']
    expect(head.words).toContain(app.offers.description)
    expect(head.words).toContain(app.description)
    const { price, shown } = passPrices[currencyOf(lang)]
    expect(app.offers.price).toBe(price)
    expect(app.offers.priceCurrency).toBe(currencyOf(lang))
    // The Dutch put the sign first.
    expect(app.offers.description.replace(/\s/g, ' ')).toContain(lang === 'nl' ? '€ 1,79' : shown)
    expect(faq.mainEntity.length).toBe(head.questions.length)
    faq.mainEntity.forEach((item: { name: string; acceptedAnswer: { text: string } }, i: number) => {
      expect(item.name).toBe(head.questions[i][0])
      expect(head.questions[i][1]).toContain(item.acceptedAnswer.text)
    })
  }
  expect(seen.size).toBe(siteLanguages.length * 2)
})

test('Spanish previews work without JavaScript and the playable demo only loads when opened', async ({
  page,
}) => {
  const raw = await readFile(new URL('es/index.html', folder), 'utf8')
  expect(raw).toContain('<html lang="es">')
  expect(raw).toContain('<title>Padel Riot · Tu propia liga de pádel</title>')
  expect(raw).toContain('property="og:description" content="La app que junta a tu grupo en la pista')
  expect(raw).toContain('property="og:image" content="' + website + 'share-es.jpg?v=')
  expect(raw).toContain('hreflang="en" href="' + website + '"')
  expect(raw).toContain('Tu propia')
  expect(raw).toContain('https://cloud.padelriot.app/?lang=es#create')
  const errors = await staticSite(page)
  const modules: string[] = []
  page.on('request', (req) => {
    if (req.resourceType() === 'script') modules.push(new URL(req.url()).pathname)
  })
  await page.goto(website + 'es/')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', website + 'es/')
  await expect(page.locator('[data-scene=hosting] .new-squad')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=es#create',
  )
  await expect(page.locator('h1').first()).toContainText('liga de pádel')
  expect(modules.some((v) => v.includes('/Demo-'))).toBe(false)
  expect(modules.some((v) => v.includes('/es-'))).toBe(true)
  expect(modules.some((v) => /\/(?:fr|de|it|pt|da|sv|nl|fi)-/.test(v))).toBe(false)
  await page.locator('.rw-foot-links a[href="#demo"]').click()
  await expect(page.locator('.demo-things button')).toHaveCount(6)
  await page.locator('.tab-bar button').first().click()
  await expect(page.getByRole('heading', { name: 'La liga', exact: true })).toBeVisible()
  await expect(page.locator('.turns h2')).toHaveText('Una cosa más te espera')
  await expect(page.getByRole('heading', { name: /¿Es correcto\?/ })).toBeVisible()
  expect(modules.some((v) => v.includes('/Demo-'))).toBe(true)
  // The demo is a way in too, not only a way back.
  await page.locator('.demo-leave').click()
  const leave = page.getByRole('dialog')
  await expect(leave.locator('a.btn.soft')).toHaveAttribute('href', '#top')
  await leave.locator('a.btn.primary').click()
  await expect(page).toHaveURL(website + 'es/#hosting')
  await expect(page.getByLabel('Nombre del grupo')).toBeInViewport()
  expect(errors).toEqual([])
})

test('one match night carries through every feature, from the poll to an agreed score', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await flat(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '#find-time')
  const at = (id: string) => page.locator(`[data-scene="${id}"]`)
  const press = (id: string, name: string | RegExp) => at(id).getByRole('button', { name }).click()

  const open = at('find-time').getByRole('button', { name: 'Open the match' })
  await expect(open).toHaveAttribute('aria-disabled', 'true')
  await press('find-time', /Friday evening/)
  await expect(at('find-time').locator('.rw-say').first()).toContainText('That’s five. Game on!')
  await expect(open).not.toHaveAttribute('aria-disabled', 'true')
  await open.click()

  await expect(page).toHaveURL(website + '#chat')
  await at('chat').getByRole('textbox').fill('Court 3? <b>Again?</b>')
  await page.keyboard.press('Enter')
  await expect(at('chat')).toContainText('Court 3? <b>Again?</b>')

  await page.evaluate(() => (location.hash = 'draw'))
  await press('draw', 'Bench one')
  // Maya has gone longest without a rest.
  await expect(at('draw').locator('.rw-say').first()).toContainText('Maya, you’re benched.')
  await press('draw', 'Pick pairs')

  await expect(page).toHaveURL(website + '#teams')
  await expect(at('teams').locator('.rw-feat')).not.toContainText('Maya')
  await press('teams', 'Draw the pairs')
  await press('teams', 'Call it')

  await expect(page).toHaveURL(website + '#picks')
  await press('picks', 'Lock it in')
  await press('picks', 'Send proof')

  await expect(page).toHaveURL(website + '#match-day')
  await press('match-day', 'Hide names')
  await expect(at('match-day')).toContainText('The other lot')
  await press('match-day', 'Get all four to agree')
  await press('match-day', 'Send to WhatsApp')
  await expect(at('match-day').locator('.rw-say').first()).toContainText('is not replying')
  // Whatever a visitor types or picks stays on the page.
  expect(
    await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }])),
  ).not.toContain('Again?')
  expect(errors).toEqual([])
})

test('the rest of the season plays, and naming a squad leads to the real thing', async ({ page }) => {
  const errors = await staticSite(page)
  await flat(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '#replay')
  const race = page.locator('[data-scene=replay]')
  const slider = race.getByRole('slider')
  await slider.focus()
  await page.keyboard.press('End')
  await expect(slider).toHaveValue('96')
  await expect(race.locator('.rw-say').first()).toContainText('Jay leads')
  await page.goto(website + '#targets')
  const cup = page.locator('[data-scene=cup]')
  await expect(cup).toBeInViewport()
  await expect(cup.getByRole('button', { name: 'Badges' })).toHaveAttribute('aria-pressed', 'true')
  await page.goto(website + '#hosting')
  await expect(page.locator('[data-scene=hosting]').getByLabel('Squad name')).toBeVisible()
  expect(errors).toEqual([])
})

test('the section bar shows every stop, or a small pill that opens to them', async ({ page }) => {
  const errors = await staticSite(page)
  await flat(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '#draw')
  const bar = page.getByRole('navigation', { name: 'Try a feature' })
  const links = bar.getByRole('link')
  const current = bar.locator('[aria-current]')
  if (page.viewportSize()!.width > 900) {
    await expect(current).toHaveText('Sit out')
    await expect(links).toHaveCount(10)
    await expect(bar.getByRole('button')).toHaveCount(0)
    await expect(bar.getByRole('link', { name: 'Cup' })).toBeInViewport({ ratio: 1 })
    await bar.getByRole('link', { name: 'Cup' }).click()
    await expect(page).toHaveURL(website + '#cup')
    expect(errors).toEqual([])
    return
  }
  const pill = bar.getByRole('button', { name: 'Try a feature: Sit out' })
  await expect(pill).toHaveAttribute('aria-expanded', 'false')
  await expect(pill).toHaveText('Sit out')
  await expect(links).toHaveCount(0)
  const box = (await pill.boundingBox())!
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.width).toBeLessThan(page.viewportSize()!.width / 2)
  await pill.click()
  await expect(pill).toHaveAttribute('aria-expanded', 'true')
  await expect(links).toHaveCount(10)
  await expect(current).toHaveText('Sit out')
  for (const link of await links.all()) {
    await expect(link).toBeInViewport({ ratio: 1 })
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  }
  // Escape, a tap elsewhere and scrolling on all put it away.
  await page.keyboard.press('Escape')
  await expect(links).toHaveCount(0)
  await expect(pill).toBeFocused()
  await pill.click()
  await page.locator('#draw').click({ position: { x: 5, y: 120 } })
  await expect(links).toHaveCount(0)
  await pill.click()
  await page.locator('#teams').evaluate((el) => el.scrollIntoView())
  await expect(bar.getByRole('button', { name: 'Try a feature: Pairs' })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  await bar.getByRole('button').click()
  await bar.getByRole('link', { name: 'Cup' }).click()
  await expect(page).toHaveURL(website + '#cup')
  await expect(page.locator('#cup')).toBeInViewport()
  await expect(links).toHaveCount(0)
  await expect(bar.getByRole('button')).toHaveText('Cup')
  expect(errors).toEqual([])
})

test('Maya’s phone runs a match night, full screen on a real one, and Back closes it', async ({
  page,
}) => {
  const errors = await staticSite(page)
  await flat(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '#apps')
  const section = page.locator('[data-scene=apps]')
  const phone = page.viewportSize()!.width <= 600
  const opener = section.getByRole('button', { name: 'Try the app' })
  if (phone) await opener.click()
  const app = phone
    ? page.getByRole('dialog')
    : section.getByRole('group', { name: 'Padel Riot on Maya’s iPhone' })
  await app.getByRole('button', { name: 'I’m in' }).click()
  if (!phone) {
    const finn = section.getByRole('group', { name: 'Padel Riot on Finn’s Android' })
    await expect(finn).toContainText('Maya’s in. That’s four.')
  }
  await expect(app.getByRole('button', { name: 'Draw the teams' })).toBeVisible()
  if (phone) {
    await page.goBack()
    await expect(app).toBeHidden()
    await expect(page).toHaveURL(website + '#apps')
    await expect(opener).toBeFocused()
    // Pick up where you left off.
    await opener.click()
    await expect(app.getByRole('button', { name: 'Draw the teams' })).toBeVisible()
  }
  const title = app.getByRole('heading', { level: 3 })
  await expect(title).toHaveText('Four in.')
  await app.getByRole('button', { name: 'Draw the teams' }).click()
  await expect(title).toHaveText(/^You’re with (Finn|Jay|Zoe)\.$/)
  await app.getByRole('button', { name: 'We’ve played. Add the score' }).click()
  await app.getByRole('button', { name: 'That’s the score' }).click()
  await expect(title).toHaveText('You won.')
  // A tap moves the celebration on.
  const tell = app.getByRole('button', { name: 'Tell the group' })
  const next = app.getByRole('button', { name: 'Next', exact: true })
  await expect(async () => {
    if (await next.isVisible()) await next.click({ timeout: 500 })
    await expect(tell).toBeVisible({ timeout: 100 })
  }).toPass()
  await tell.click()
  await expect(title).toHaveText('Sent')
  // The bar is out of sight in full screen, so the way in comes at the end of the night.
  const start = app.getByRole('button', { name: 'Start free' })
  await expect(start).toHaveCount(phone ? 1 : 0)
  // Five tabs, and each one goes somewhere.
  const tabs = app.getByRole('navigation').getByRole('button')
  await expect(tabs).toHaveText(['Home', 'Matches', 'Cup', 'Stats', 'Squad'])
  for (const [name, words] of [
    ['Matches', 'Pick one and have a go.'],
    ['Cup', 'One more for the Cup'],
    ['Stats', /top/],
    ['Squad', 'The Thursday Club'],
    ['Home', 'Sent'],
  ] as const) {
    const tab = tabs.filter({ hasText: name })
    await tab.click()
    await expect(tab).toHaveAttribute('aria-current', 'page')
    await expect(title).toHaveText(words)
  }
  expect(errors).toEqual([])
})

test('the 3D court arrives after the words, and the page doesn’t need it', async ({ page }) => {
  const errors = await staticSite(page)
  const scripts: string[] = []
  page.on('request', (r) => {
    if (r.resourceType() === 'script') scripts.push(new URL(r.url()).pathname)
  })
  let release!: () => void
  const slow = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/assets/create-*.js', async (r) => {
    await slow
    await r.fallback()
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website)
  await expect.poll(() => scripts.some((s) => s.includes('/create-'))).toBe(true)
  await expect(page.locator('.rw[data-flat] h1')).toBeVisible()
  await expect(page.locator('.rw-stage canvas')).toHaveCount(0)
  release()
  if (await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))
    await expect(page.locator('.rw-stage canvas')).toHaveCount(1)
  expect(scripts.some((s) => s.includes('/Demo-'))).toBe(false)
  expect(errors).toEqual([])
})

test('a link to a scene lands there even when the browser first stops a screen too far', async ({
  page,
}) => {
  await staticSite(page)
  // What Safari sometimes does on a first visit: it's off just as the page checks where it is.
  await page.addInitScript(() => {
    const find = document.querySelector.bind(document)
    document.querySelector = (selector: string) => {
      const found = find<HTMLElement>(selector)
      if (selector === ':target' && found) {
        document.querySelector = find
        scrollTo({ top: found.offsetTop + innerHeight * 1.4, behavior: 'instant' })
      }
      return found
    }
  })
  await page.goto(website + '#chat')
  await expect(page.locator('.rw-nav [aria-current]')).toHaveText('Chat')
  const off = () =>
    page.locator('#chat .rw-pin').evaluate((el) => Math.abs(Math.round(el.getBoundingClientRect().top)))
  await expect.poll(off).toBeLessThan(40)
})

test('questions land under the header, from a link or straight from an address in any language', async ({
  page,
}, info) => {
  const errors = await staticSite(page)
  await flat(page)
  const heading = page.locator('#questions-title')
  const top = () => heading.evaluate((el) => Math.round(el.getBoundingClientRect().top))
  await page.goto(website)
  if (info.project.name === 'mobile') await page.locator('.rw-menu summary').click()
  await page.locator('.public-nav a[href="#faq"]:visible').first().click()
  await expect(heading).toBeFocused()
  await expect.poll(top).toBeGreaterThan(40)
  expect(await top()).toBeLessThan(200)
  for (const lang of ['de', 'fi']) {
    await page.goto(website + '?lang=' + lang + '#faq')
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
    await expect.poll(async () => Math.abs((await top()) - 88), lang).toBeLessThan(40)
  }
  expect(errors).toEqual([])
})

async function spills(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    const boxes = document.querySelectorAll<HTMLElement>(
      'html,.public-nav,.rw-feat,.rw-btn,.rw-choice button,.rw-offer,.rw-long,.rw-compare,.rw-stats',
    )
    return (
      [...boxes]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        // Headlines may be wider than their column, never than the screen.
        .concat(
          [...document.querySelectorAll<HTMLElement>('.rw-title span')].filter(
            (el) => el.getBoundingClientRect().right > innerWidth,
          ),
        )
        .map((el) => (el.className || el.nodeName) + ' · ' + el.textContent!.slice(0, 40))
    )
  })
}
test('the whole page fits phones, tablets and desktops in every language', async ({ page }, info) => {
  test.slow()
  const errors = await staticSite(page)
  await flat(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const lang of ['en', 'es', 'fr', 'de', 'it', 'nl', 'pt', 'sv', 'da', 'fi']) {
    await page.goto(website + '?lang=' + lang)
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
    for (const width of info.project.name === 'mobile'
      ? [320, 360, 390, 430]
      : [768, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: width < 600 ? 740 : 900 })
      expect(await spills(page), lang + ' at ' + width).toEqual([])
      const bar = await page.locator('.public-nav').evaluate((nav) => {
        const shown = [...nav.children].map((el) => el.getBoundingClientRect()).filter((r) => r.width)
        return shown.every((r, i) => r.right <= innerWidth && (!i || shown[i - 1].right <= r.left + 1))
      })
      expect(bar, lang + ' header at ' + width).toBe(true)
    }
  }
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

test('words line up with the logo and the header turns to glass', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Phones have one column')
  await staticSite(page)
  await flat(page)
  for (const [width, height] of [
    [1280, 800],
    [1876, 1290],
    [2560, 1300],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto(website)
    const logo = (await page.locator('.rw-brand').boundingBox())!.x
    for (const title of ['top-title', 'why-title', 'questions-title'])
      expect(
        Math.abs(
          (await page.locator('#' + title).evaluate((el) => el.getBoundingClientRect().x)) - logo,
        ),
      ).toBeLessThan(2)
  }
  const glass = () =>
    page.locator('.rw-header').evaluate((el) => {
      const { opacity, backdropFilter } = getComputedStyle(el, '::before')
      return opacity + ' ' + backdropFilter.split('(')[0]
    })
  await expect.poll(glass).toBe('0 blur')
  await page.goto(website + '#faq')
  await expect.poll(glass).toBe('1 blur')
})
