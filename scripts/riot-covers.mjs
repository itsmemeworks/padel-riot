// Run after npm run build:website. Capture the opening rally directly from the
// site. No live squad, cookies or external assets are used.
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { statSync } from 'node:fs'
const site = 'https://padelriot.app/'
const shots = [
  // Link previews in each prerendered language, then the picture in the README.
  { file: 'share-en.jpg', path: '', size: [1200, 630], poster: true },
  { file: 'share-es.jpg', path: 'es/', size: [1200, 630], poster: true },
  { file: 'cover.png', path: '', size: [1300, 821] },
]
const browser = await chromium.launch({
  ...(process.env.RIOT_CHROME ? { channel: 'chrome' } : {}),
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
try {
  for (const { file, path, size, poster } of shots) {
    const page = await browser.newPage({
      viewport: { width: size[0], height: size[1] },
      locale: path ? 'es-ES' : 'en-GB',
    })
    await page.route('**/*', (r) => {
      const url = new URL(r.request().url())
      if (
        url.origin + '/' !== site ||
        !/^\/(?:es\/|(?:assets|fonts)\/[\w.-]+|[a-z-]+\.(?:webp|svg))?$/.test(url.pathname)
      )
        return url.protocol === 'data:' ? r.continue() : r.abort()
      return r.fulfill({
        path: resolve(
          'build/website',
          url.pathname.slice(1) + (url.pathname.endsWith('/') ? 'index.html' : ''),
        ),
      })
    })
    await page.goto(site + path)
    if (poster)
      await page.addStyleTag({
        content: `
.rw .public-nav > :not(.rw-brand), .rw-hero .rw-copy > :not(.rw-title, p) { display: none !important }
.rw .rw-brand img { width: 200px }
.rw-hero .rw-copy > p { font-size: 25px }`,
      })
    await page.locator('.rw:not([data-flat]) .rw-stage canvas').waitFor({ timeout: 20000 })
    await page.evaluate(() => document.fonts.ready)
    // The night has played out and the score is up.
    await page.locator('.rw-news', { hasText: '6–4' }).waitFor({ timeout: 60000 })
    await page.waitForTimeout(1400)
    const output = 'docs/screens/' + file
    await page.screenshot({
      path: output,
      ...(file.endsWith('.jpg') ? { type: 'jpeg', quality: 91 } : {}),
    })
    console.log(file, statSync(output).size, 'bytes')
    await page.close()
  }
} finally {
  await browser.close()
}
