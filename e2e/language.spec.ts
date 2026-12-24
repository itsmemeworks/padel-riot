import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { website } from '../shared/source'
import { languages } from '../src/language'

import { staticSite } from './match-site'
const selector = '.language-control select'
test('the public website, setup and demo share a language without losing the setup code or drafts', async ({
  page,
}) => {
  const requests = await staticSite(page)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '?lang=es-MX#install')
  const language = page.locator(selector).first()
  await expect(language).toHaveValue('es')
  await expect(page.locator('html')).toHaveAttribute('lang', /^es/i)
  const code = page.locator('#private-code')
  const before = await code.inputValue()
  expect(before.length).toBeGreaterThan(12)
  await language.selectOption('en')
  await expect(language).toHaveValue('en')
  expect((await code.inputValue()) === before).toBe(true)
  expect(page.url()).not.toContain(before)
  await page.evaluate(() => (location.hash = 'install/practice'))
  const squad = page.locator('.setup-fields input').first()
  await squad.fill('The {0} Club')
  await language.selectOption('es')
  await expect(language).toHaveValue('es')
  await expect(squad).toHaveValue('The {0} Club')
  await page.evaluate(() => (location.hash = 'demo'))
  await expect(page.getByRole('heading', { name: /Jugamos, Maya/ })).toBeVisible()
  await expect(page.locator('.tab-bar')).toContainText('Partidos')
  await expect(page.getByText('Su peor pesadilla', { exact: true })).toBeVisible()
  await page.evaluate(() => (location.hash = 'demo/inbox'))
  await expect(page.getByText('Todo listo para el sorteo')).toBeVisible()
  await page.evaluate(() => (location.hash = 'top'))
  await expect(page.locator('h1').first()).toContainText('Tan amigos.')
  await expect(page.locator('.host-future a')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=es#create',
  )
  await expect(page.locator('.lead .new-squad')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=es#create',
  )
  await expect(page.locator('.public-nav .app-link')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=es',
  )
  await expect(page.locator('.host-future')).toContainText('1,49 £')
  await language.selectOption('en')
  await expect(page.locator('.public-nav .app-link')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/?lang=en',
  )
  await expect(page.locator('.lead .new-squad')).toHaveAttribute(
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
    const language = page.locator(selector).first()
    await expect(language).toHaveValue('es')
    await page
      .getByRole('textbox', { name: 'Mensaje de Playtomic', exact: true })
      .fill(
        '*PARTIDO EN PÁDEL NORTE*\n📅 23 de diciembre de 2032, 15:30 (90min)\n📍 Madrid\nPista 3\n✅ Luca (3.7)',
      )
    await page.getByRole('button', { name: 'Usar datos' }).click()
    await expect(page.locator('input[type=date]')).toHaveValue('2032-12-23')
    await expect(page.locator('input[type=time]')).toHaveValue('15:30')
    await expect(page.locator('input[maxlength="80"]')).toHaveValue('Pádel Norte')
    await page.locator('input[maxlength="80"]').fill('Draw {2}')
    await language.selectOption('en')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB')
    await expect(page.locator('input[maxlength="80"]')).toHaveValue('Draw {2}')
    await expect(page.locator('input[maxlength="30"]')).toHaveValue('Pista 3')
    await page.reload()
    await expect(language).toHaveValue('en')
    await page.goto('/?lang=es#demo/chat/next')
    await expect(page.getByText('Qué generoso, Finn.', { exact: true })).toBeVisible()
    const chat = page.locator('form input').first()
    await chat.fill('Home {0}')
    await language.selectOption('en')
    await expect(language).toHaveValue('en')
    await expect(chat).toHaveValue('Home {0}')
    await chat.press('Enter')
    await expect(page.getByText('Home {0}', { exact: true })).toBeVisible()
    await language.selectOption('es')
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
  const language = page.locator(selector).first()
  const labels = new Map<string, Record<string, string>>()
  for (const code of Object.keys(languages)) {
    if (code === 'en') continue
    const file = new URL('../src/locales/' + code + '.json', import.meta.url)
    labels.set(code, JSON.parse(await readFile(file, 'utf8')))
  }
  test.slow()
  for (const route of ['top', 'demo']) {
    if (route === 'demo') await page.evaluate(() => (location.hash = 'demo'))
    await expect(page.locator(route === 'demo' ? '.demo-bar' : '.public-nav')).toBeVisible()
    for (const width of [320, 741, 1024, 1071]) {
      await page.setViewportSize({ width, height: 812 })
      for (const code of Object.keys(languages)) {
        await language.selectOption(code)
        await expect(language).toHaveValue(code)
        await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + code + '(-|$)', 'i'))
        const key = route === 'top' ? 'Good mates.' : 'Home'
        const label = labels.get(code)?.[key] ?? key
        await expect(
          page.locator(route === 'top' ? 'h1' : '.tab-bar [aria-current=page]').first(),
        ).toContainText(label)
        const overflow = await page.evaluate(async () => {
          await document.fonts.ready
          return [
            ...document.querySelectorAll(
              'html,.public-nav,.site-launch,.hosting,.site-foot,.stepper,.sample-controls,.race-top,.race-toggle,.club-header,.demo-bar,.tab-bar',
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

test('the homepage fits under eight phone screens in all ten languages', async ({ page }) => {
  const extra = await staticSite(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website)
  const select = page.locator(selector).first()
  await expect(page.locator('.public-nav')).toBeVisible()
  for (const id of ['draw', 'numbers', 'match-day', 'hosting'])
    await expect(page.locator('#' + id)).toBeVisible()
  await expect(page.locator('.lead a[href="#demo"]')).toBeVisible()
  for (const code of Object.keys(languages)) {
    await select.selectOption(code)
    await expect(select).toHaveValue(code)
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + code + '(-|$)', 'i'))
    const size = await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise(requestAnimationFrame)
      return {
        height: document.documentElement.scrollHeight,
        width: document.documentElement.scrollWidth,
      }
    })
    expect.soft(size.height, code).toBeLessThan(8 * 844)
    expect.soft(size.width, code).toBeLessThanOrEqual(390)
  }
  expect(extra).toEqual([])
})

test('translated replay notes clear both teams and actions on short phones', async ({ page }) => {
  test.slow()
  await staticSite(page)
  await page.setViewportSize({ width: 320, height: 585 })
  await page.goto(website + '?lang=es#draw')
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
  const language = page.locator(selector).first()
  await expect(language).toHaveValue('es')
  const worker = () => page.evaluate(async () => (await navigator.serviceWorker.ready).active?.scriptURL)
  const before = await worker()
  // A locale in the URL makes the browser install a replacement mid-navigation.
  expect(before).toBe(new URL('/alerts.js', page.url()).href)
  await language.selectOption('en')
  await expect(language).toHaveValue('en')
  await page.reload()
  await expect(language).toHaveValue('en')
  expect(await worker()).toBe(before)
  await language.selectOption('es')
  await expect(language).toHaveValue('es')
  await page.reload()
  await expect(language).toHaveValue('es')
  expect(await worker()).toBe(before)
})
