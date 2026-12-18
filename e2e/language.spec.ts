import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { website } from '../shared/source'
import { languages } from '../src/language'

const publicSite = new URL('../build/website/index.html', import.meta.url)
const selector = '.language-control select'
test('the offline website, setup and demo share a language without losing the setup code or drafts', async ({
  page,
}) => {
  const body = await readFile(publicSite, 'utf8')
  const requests: string[] = []
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => {
    requests.push(r.request().url())
    return r.request().url().startsWith(website)
      ? r.fulfill({ body, contentType: 'text/html; charset=utf-8' })
      : r.abort()
  })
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
  expect(errors).toEqual([])
  expect(requests).toHaveLength(1)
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
      .getByPlaceholder('Pega el mensaje o el enlace…')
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

test('every language fits a narrow phone and a desktop without an extra network request in the standalone build', async ({
  page,
}) => {
  const body = await readFile(publicSite, 'utf8')
  const requests: string[] = []
  await page.route('**/*', (r) => {
    requests.push(r.request().url())
    return r.fulfill({ body, contentType: 'text/html; charset=utf-8' })
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website)
  const language = page.locator(selector).first()
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 812 })
    for (const code of Object.keys(languages)) {
      await language.selectOption(code)
      await expect(language).toHaveValue(code)
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + code + '(-|$)', 'i'))
      const overflow = await page.evaluate(async () => {
        await document.fonts.ready
        return [...document.querySelectorAll('html,.public-nav,.site-launch,.hosting,.site-foot')]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((e) => e.className || e.nodeName)
      })
      expect(overflow, code + ' at ' + width).toEqual([])
    }
  }
  expect(requests).toHaveLength(1)
})
