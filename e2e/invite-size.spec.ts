import { expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { it } from './intercepted'
import { make } from '../test/host'

// Serve the built files even on the development test server. Measure each
// script fetched up to the interactive form, including the locale dictionary.
it('a cold invite loads less than 140 kB of script and no sample portraits', async ({
  page,
}, testInfo) => {
  const h = make()
  try {
    const { group, token } = await h.squad(2)
    const friend = h.client()
    const files = new Map<string, number>()
    await page.route('**/*', async (route) => {
      const req = route.request(),
        url = new URL(req.url())
      if (url.pathname === '/api/riot')
        return route.fulfill({
          json: await friend.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, url.search),
        })
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {} })
      const path = url.pathname === '/' ? '/index.html' : url.pathname
      if (!/^\/[\w/.-]+$/.test(path) || path.includes('..')) return route.abort()
      const source = 'dist' + path
      if (path.endsWith('.js') || path.endsWith('.webp'))
        files.set(path, gzipSync(readFileSync(source)).length)
      await route.fulfill({ path: source })
    })
    for (const language of ['en', 'es', 'it', 'fr', 'pt', 'nl', 'de', 'sv', 'da', 'fi']) {
      const dictionary =
        language === 'en' ? {} : JSON.parse(readFileSync('src/locales/' + language + '.json', 'utf8'))
      const copy = (key: string) => dictionary[key] ?? key
      files.clear()
      await page.goto('/?lang=' + language + '#join/' + group + '/' + token)
      const field = page.locator('.door[data-moment=five] input').first()
      await expect(field).toHaveAttribute('placeholder', copy('Alba de la Fuente'))
      await field.fill('Ama')
      await expect(
        page
          .locator(
            '.door[data-moment=five] form button[type=submit], .door[data-moment=five] form .primary',
          )
          .first(),
      ).toBeEnabled()
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + language))
      const bytes = [...files].reduce((sum, [key, n]) => sum + (key.endsWith('.js') ? n : 0), 0)
      testInfo.annotations.push({ type: 'gzip', description: language + ' · ' + bytes + ' bytes' })
      expect(bytes).toBeGreaterThan(0)
      expect.soft(bytes, language + ' cold invite bytes').toBeLessThan(140000)
      expect.soft([...files.keys()].filter((path) => path.endsWith('/club.webp'))).toEqual([])
      // Follow a route that needs the full dictionary in the same document.
      await page.evaluate(() => {
        location.hash = 'app'
      })
      await expect(page.locator('main h1').first()).toHaveText(copy('Good mates. Bad losers.'))
      h.advance(61000)
    }
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('switching on an invite keeps the small dictionary until the next page', async ({ page }) => {
  const h = make()
  try {
    const { group, token } = await h.squad(2)
    const friend = h.client()
    await page.route('**/api/riot*', async (route) => {
      const req = route.request()
      await route.fulfill({
        json: await friend.hit(
          req.method() === 'POST' ? req.postDataJSON() : undefined,
          new URL(req.url()).search,
        ),
      })
    })
    const files: string[] = []
    page.on('request', (req) => {
      const path = new URL(req.url()).pathname
      if (path.startsWith('/assets/')) files.push(path)
    })
    await page.goto('/#join/' + group + '/' + token)
    const field = page.locator('.door[data-moment=five] input').first()
    await field.fill('Ama')
    const select = page.locator('.language-control select').first()
    await page.route('**/assets/_riot-invite-nl-*.js', (route) => route.abort(), { times: 1 })
    await select.selectOption('nl')
    const alert = page.locator('.language [role=alert]')
    await expect(alert.first()).toBeVisible()
    await expect(field).toHaveValue('Ama')
    await select.selectOption('nl')
    await expect(alert).toHaveCount(0)
    await expect(page.locator('html')).toHaveAttribute('lang', /^nl/)
    await expect(field).toHaveValue('Ama')
    expect.soft(files.some((path) => path.startsWith('/assets/_riot-invite-nl-'))).toBe(true)
    expect.soft(files.some((path) => path.startsWith('/assets/nl-'))).toBe(false)
    await page.evaluate(() => {
      location.hash = 'app'
    })
    const nl = JSON.parse(readFileSync('src/locales/nl.json', 'utf8'))
    await expect(page.locator('main h1').first()).toHaveText(nl['Good mates. Bad losers.'])
    expect(files.some((path) => path.startsWith('/assets/nl-'))).toBe(true)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('only the latest language choice can show a download error', async ({ page }) => {
  const pt = /\/assets\/pt-[\w-]+\.js$/
  let attempts = 0
  page.on('request', (req) => {
    if (pt.test(new URL(req.url()).pathname)) attempts++
  })
  let release!: () => void
  const hold = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(pt, async (r) => {
    await hold
    // A partial script served by a recovering connection can also fail
    // during evaluation. Engines cache that failure by module identity.
    await r.fulfill({
      contentType: 'text/javascript',
      body: "throw new Error('Language module unavailable')",
    })
  })
  try {
    await page.goto('/#demo/cups/preview')
    const preview = page.locator('.pretend-season')
    await preview.getByRole('button', { name: 'Full, 24 matches', exact: true }).click()
    await preview.getByRole('button', { name: 'Skip to the end' }).click()
    const select = page.locator('.language-control select').first()
    await page.locator('.demo-change').click()
    const slow = page.waitForRequest(pt)
    await select.selectOption('pt')
    await slow
    await select.selectOption('nl')
    await expect(page.locator('html')).toHaveAttribute('lang', /^nl/)
    // Let the late import rejection reach React before checking its effect.
    await page.evaluate(() => {
      window.addEventListener(
        'vite:preloadError',
        () => {
          requestAnimationFrame(() =>
            requestAnimationFrame(() => (document.body.dataset.settled = 'yes')),
          )
        },
        { once: true },
      )
    })
    release()
    await expect(page.locator('body')).toHaveAttribute('data-settled', 'yes')
    const alert = page.locator('.language [role=alert]')
    await expect(alert).toHaveCount(0)
    await expect(preview.locator('tbody .season-p')).toHaveText(Array(8).fill('12'))
    await select.selectOption('pt')
    await expect(alert.first()).toBeVisible()
    await expect(select).toHaveValue('nl')
    // Some engines retain the failure for the life of a module URL. Each
    // explicit retry must make a real request without leaving the Cup.
    expect(attempts).toBe(2)
    await page.unroute(pt)
    await select.selectOption('pt')
    await expect(page.locator('html')).toHaveAttribute('lang', /^pt/)
    expect(attempts).toBe(3)
    await expect(alert).toHaveCount(0)
    await expect(preview.locator('tbody .season-p')).toHaveText(Array(8).fill('12'))
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
  }
})
