// The public repository is hosted under a subdirectory on GitHub Pages.
// Fail before publishing if it would reach out to the account root.
import { chromium, webkit } from 'playwright'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const root = 'https://itsmemeworks.github.io/padel-riot/'
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium && process.env.RIOT_CHROME ? { channel: 'chrome' } : {},
  )
  try {
    const page = await browser.newPage({
      viewport: { width: 375, height: 720 },
      reducedMotion: 'reduce',
      locale: 'en-GB',
    })
    const unexpected = []
    const files = []
    page.on('pageerror', (e) => unexpected.push(e.message))
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url())
      if (r.request().method() !== 'GET' || !u.href.startsWith(root) || u.pathname.includes('%')) {
        unexpected.push(u.href)
        return r.abort()
      }
      const file =
        u.pathname.slice('/padel-riot/'.length) + (u.pathname.endsWith('/') ? 'index.html' : '')
      files.push(file)
      return r.fulfill({ path: resolve('build/pages', file) })
    })
    await page.goto(root + 'es/')
    await page.waitForFunction(
      () =>
        document.documentElement.lang.startsWith('es') &&
        document.querySelector('select')?.value === 'es',
    )
    await page.locator('.rw-foot-links a[href="#demo"]').click()
    await page.getByRole('heading', { name: /Jugamos, Maya/ }).waitFor()
    await page.evaluate(() => {
      location.hash = 'top'
    })
    // On a phone the picker is in the menu.
    await page.locator('.rw-menu summary').click()
    await page.locator('.rw-menu select').selectOption('en')
    await page.waitForURL(root + '?lang=en#top')
    await page.waitForFunction(
      () => document.querySelector('.app-link')?.href === 'https://cloud.padelriot.app/?lang=en',
    )
    assert.deepEqual(unexpected, [])
    for (const file of ['wordmark-line-on-dark.svg', 'ball.webp', 'club.webp', 'fonts/anton.woff2'])
      assert.ok(files.includes(file), file)
    console.log(engine.name(), 'mirror draw, fonts, Spanish demo and Cloud handoff passed')
  } finally {
    await browser.close()
  }
}
