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
      const field = page.locator('.join-page input').first()
      await expect(field).toHaveAttribute('placeholder', copy('Name on the leaderboard'))
      await field.fill('Ama')
      await expect(
        page.locator('.join-page form button[type=submit], .join-page form .primary').first(),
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
      await expect(page.locator('main h1').first()).toHaveText(copy('Your clubhouses'))
      h.advance(61000)
    }
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
