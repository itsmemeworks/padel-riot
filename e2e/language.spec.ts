import { demoLanguage } from './demo-size'
import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { website } from '../shared/source'
import { languages } from '../src/language'

import { staticSite } from './match-site'
const selector = '.language-control select'
// On a small screen the website keeps its picker in the menu.
async function speak(page: Page, code: string) {
  const picker = page.locator(selector).filter({ visible: true })
  const menu = page.locator('.rw-menu summary')
  const tucked = !(await picker.count())
  if (tucked) await menu.click()
  await picker.first().selectOption(code)
  await expect(page.locator(selector).first()).toHaveValue(code)
  if (tucked) await menu.click()
}
test('the public website, setup and demo share a language without losing the setup code or drafts', async ({
  page,
}) => {
  const requests = await staticSite(page)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '?lang=es-MX#install/cloudflare')
  const language = page.locator(selector).first()
  await expect(language).toHaveValue('es')
  await expect(page.locator('html')).toHaveAttribute('lang', /^es/i)
  const code = page.locator('#private-code')
  const before = await code.inputValue()
  expect(before.length).toBeGreaterThan(12)
  await speak(page, 'en')
  await expect(language).toHaveValue('en')
  expect((await code.inputValue()) === before).toBe(true)
  expect(page.url()).not.toContain(before)
  await page.evaluate(() => (location.hash = 'install/practice'))
  await expect(page).toHaveURL(/#install$/)
  await expect(page.locator('a[href="#install/practice"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Choose your address' }).click()
  const address = page.locator('.su-address input')
  await address.fill('padel.example.com')
  await speak(page, 'es')
  await expect(language).toHaveValue('es')
  await expect(address).toHaveValue('padel.example.com')
  await page.evaluate(() => (location.hash = 'install/cloudflare'))
  expect((await code.inputValue()) === before).toBe(true)
  expect(page.url()).not.toContain(before)
  await page.evaluate(() => (location.hash = 'demo/home'))
  await expect(page.getByRole('heading', { name: /¿Es correcto\?/ })).toBeVisible()
  await expect(page.locator('.tab-bar')).toContainText('Partidos')
  await expect(page.getByText('Su peor pesadilla', { exact: true })).toBeVisible()
  await page.evaluate(() => (location.hash = 'demo/inbox'))
  await expect(page.getByText('Todo listo para el sorteo').first()).toBeVisible()
  await page.evaluate(() => (location.hash = 'top'))
  await expect(page.locator('h1').first()).toContainText('Tu propia')
  await expect(page.locator('[data-scene=hosting] .new-squad')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=es#create',
  )
  await expect(page.locator('.public-nav .app-link').first()).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=es',
  )
  await expect(page.locator('.rw-offer')).toContainText('1,79 €')
  await speak(page, 'en')
  await expect(page.locator('.public-nav .app-link').first()).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=en',
  )
  await expect(page.locator('[data-scene=hosting] .new-squad')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=en#create',
  )
  expect(errors).toEqual([])
  expect(requests).toEqual([])
})

test('a live build recognises Spanish, imports the share, and preserves unsaved booking data', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, locale: 'es-ES' })
  try {
    await page.goto('/#demo/book')
    await expect(page.locator('html')).toHaveAttribute('lang', /^es/i)
    await page.locator('.demo-change').click()
    const language = page.locator('.demo-prefs select')
    await expect(language).toHaveValue('es')
    await page.keyboard.press('Escape')
    await expect(language).toHaveCount(0)
    await page.getByRole('button', { name: 'Pegar el mensaje' }).click()
    await page
      .getByRole('textbox', { name: /Mensaje de Playtomic/ })
      .fill(
        '*PARTIDO EN PÁDEL NORTE*\n📅 23 de diciembre de 2032, 15:30 (90min)\n📍 Madrid\nPista 3\n✅ Luca (3.7)',
      )
    await page.getByRole('button', { name: 'Usar datos' }).click()
    await expect(page.locator('.ticket-message mark').filter({ hasText: /2032/ })).toContainText(
      '23 de diciembre de 2032',
    )
    await expect(page.locator('.ticket-stub [data-ink=day]')).toContainText('23 dic')
    await expect(page.locator('.ticket-stub [data-ink=time]')).toContainText('15:30')
    await expect(page.locator('.ticket-stub [data-ink=time]')).toContainText('17:00')
    await page.locator('.ticket-stub [data-ink=venue]').click()
    await expect(page.locator('input[maxlength="80"]')).toHaveValue('Pádel Norte')
    await page.locator('input[maxlength="80"]').fill('Draw {2}')
    // Change language before booking and re-open the draft. On phones
    // the language picker and the venue editor are separate sheets.
    await page.locator('.ticket-fix .primary').click()
    await demoLanguage(page, 'en')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB')
    await page.locator('.ticket-stub [data-ink=venue]').click()
    await expect(page.locator('input[maxlength="80"]')).toHaveValue('Draw {2}')
    await expect(page.locator('input[maxlength="30"]')).toHaveValue('Pista 3')
    await page.reload()
    await page.locator('.demo-change').click()
    await expect(language).toHaveValue('en')
    await page.goto('/?lang=es#demo/chat/next')
    await expect(page.getByText('Qué generoso, Finn.', { exact: true })).toBeVisible()
    const chat = page.locator('form.compose').getByRole('textbox')
    await chat.fill('Home {0}')
    await demoLanguage(page, 'en')
    await expect(chat).toHaveValue('Home {0}')
    await chat.press('Enter')
    await expect(page.getByText('Home {0}', { exact: true })).toBeVisible()
    await demoLanguage(page, 'es')
    await expect(page.getByText('Home {0}', { exact: true })).toBeVisible()
    await expect(page.getByText('Qué generoso, Finn.', { exact: true })).toBeVisible()
  } finally {
    await page.close()
  }
})

test('every language fits a phone, tablet and desktop using only local web assets', async ({ page }) => {
  const requests = await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website)
  const labels = new Map<string, Record<string, string>>()
  for (const code of Object.keys(languages)) {
    if (code === 'en') continue
    const words = async (folder: string) =>
      JSON.parse(await readFile(new URL(folder + code + '.json', import.meta.url), 'utf8'))
    labels.set(code, {
      ...(await words('../src/locales/')),
      ...(await words('../src/website/locales/')),
    })
  }
  test.slow()
  for (const route of ['top', 'demo']) {
    if (route === 'demo') await page.evaluate(() => (location.hash = 'demo/home'))
    await expect(page.locator(route === 'demo' ? '.demo-bar' : '.public-nav')).toBeVisible()
    for (const width of [320, 741, 1024, 1071]) {
      await page.setViewportSize({ width, height: 812 })
      for (const code of Object.keys(languages)) {
        if (route === 'demo') await demoLanguage(page, code)
        else await speak(page, code)
        await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + code + '(-|$)', 'i'))
        const key = route === 'top' ? 'padel league.' : 'Home'
        const label = labels.get(code)?.[key] ?? key
        await expect(
          page.locator(route === 'top' ? 'h1' : '.tab-bar [aria-current=page]').first(),
        ).toContainText(label)
        const overflow = await page.evaluate(async () => {
          await document.fonts.ready
          return [
            ...document.querySelectorAll(
              'html,.public-nav,.rw-title,.rw-offer,.rw-foot-links,.club-header,.demo-bar,.tab-bar',
            ),
          ]
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .map((e) => e.className || e.nodeName)
        })
        expect(overflow, route + ' · ' + code + ' at ' + width).toEqual([])
      }
    }
  }
  expect(requests).toEqual([])
})

test('translated replay notes clear both teams and actions on short phones', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 320, height: 585 })
  await page.goto('/?lang=es#draw')
  await page.locator('.draw-switch button').last().click()
  await page.locator('.sample-controls .btn').click()
  const arena = page.locator('.arena-overlay')
  await arena.locator('.show-controls .compact').click()
  await expect(arena.locator('.jersey.latched')).toHaveCount(4)
  const locked = await arena.locator('.jersey b').allTextContents()
  // Force the end of the entrance animation so measurements use the resting cards.
  await arena.evaluate((el) => {
    for (const card of el.querySelectorAll('.team-block'))
      for (const a of card.getAnimations()) a.finish()
  })
  // A phone rotation may reflow the byline and final action after the draw.
  for (const [width, height] of [
    [320, 585],
    [375, 650],
    [390, 844],
    [744, 390],
  ]) {
    await page.setViewportSize({ width, height })
    const errors = await arena.evaluate(async (el) => {
      await document.fonts.ready
      const rect = (s: string) => el.querySelector(s)!.getBoundingClientRect()
      const issues: string[] = []
      const cards = rect('.team-arena')
      if (cards.top < rect('.cinema-row').bottom + 4) issues.push('heading')
      if (cards.bottom > rect('.show-controls').top - 4) issues.push('replay note')
      for (const a of el.querySelectorAll('button')) {
        const r = a.getBoundingClientRect()
        if (
          r.left < 0 ||
          r.right > innerWidth + 1 ||
          r.bottom > innerHeight + 1 ||
          a.scrollWidth > a.clientWidth + 1
        )
          issues.push(a.textContent || 'control')
      }
      return issues
    })
    expect(errors, width + ' × ' + height).toEqual([])
    expect(await arena.locator('.jersey b').allTextContents()).toEqual(locked)
  }
})

test('switching language keeps the offline worker in place across an immediate reload', async ({
  page,
}) => {
  await page.goto('/?lang=es#demo/book')
  await page.locator('.demo-change').click()
  const language = page.locator(selector).first()
  await expect(language).toHaveValue('es')
  const worker = () => page.evaluate(async () => (await navigator.serviceWorker.ready).active?.scriptURL)
  const before = await worker()
  // A locale in the URL makes the browser install a replacement mid-navigation.
  expect(before).toBe(new URL('/alerts.js', page.url()).href)
  await language.selectOption('en')
  await expect(language).toHaveValue('en')
  await page.reload()
  await page.locator('.demo-change').click()
  await expect(language).toHaveValue('en')
  expect(await worker()).toBe(before)
  await language.selectOption('es')
  await expect(language).toHaveValue('es')
  await page.reload()
  await page.locator('.demo-change').click()
  await expect(language).toHaveValue('es')
  expect(await worker()).toBe(before)
})

test('a page left open across a release still changes language, and says so when it can’t', async ({
  page,
}) => {
  await staticSite(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let connected = true
  let released = true
  await page.route(/\/logo\.svg\?/, (route) =>
    connected ? route.fulfill({ path: 'public/logo.svg' }) : route.abort(),
  )
  // The language files this page knows about went with the last release.
  await page.route(/\/assets\/(?:it|fr)-[^/]+\.js$/, (route) =>
    released ? route.fulfill({ status: 404, body: 'Not found' }) : route.fallback(),
  )
  await page.goto(website + '#chat')
  const title = page.locator('h1').first()
  await expect(title).toContainText('Your own')
  connected = false
  await speak(page, 'en')
  const picker = page.locator(selector).filter({ visible: true })
  if (!(await picker.count())) await page.locator('.rw-menu summary').click()
  await picker.first().selectOption('it')
  await expect(page.getByRole('alert').first()).toContainText('Couldn’t load this language')
  await expect(title).toContainText('Your own')
  connected = true
  page.once('framenavigated', () => (released = false))
  await picker.first().selectOption('fr')
  await expect(page.locator('html')).toHaveAttribute('lang', /^fr/)
  await expect(title).toContainText('Votre ligue')
  expect(new URL(page.url()).searchParams.get('lang')).toBe('fr')
  await expect(page.locator('#chat')).toBeInViewport()
})
