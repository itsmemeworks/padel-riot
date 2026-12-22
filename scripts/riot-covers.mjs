// Run after npm run build:website. Capture a settled, fictional team draw
// directly from the site. No live squad, cookies or external assets are used.
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { statSync } from 'node:fs'
const browser = await chromium.launch(process.env.RIOT_CHROME ? { channel: 'chrome' } : {})
try {
  await Promise.all(
    ['en', 'es'].map(async (lang) => {
      const page = await browser.newPage({
        viewport: { width: 1200, height: 630 },
        locale: lang === 'es' ? 'es-ES' : 'en-GB',
        reducedMotion: 'no-preference',
      })
      const site = 'https://padelriot.app/'
      await page.route('**/*', (r) => {
        const url = new URL(r.request().url())
        if (
          url.origin + '/' !== site ||
          !/^\/(?:es\/|(?:assets|fonts)\/[\w.-]+|[a-z]+\.(?:webp|svg))?$/.test(url.pathname)
        )
          return r.abort()
        return r.fulfill({
          path: resolve(
            'build/website',
            url.pathname.slice(1) + (url.pathname.endsWith('/') ? 'index.html' : ''),
          ),
        })
      })
      await page.goto(site + (lang === 'es' ? 'es/' : ''))
      await page.addStyleTag({
        content: `
 .site .site-header {position:absolute;top:62px;left:5%;background:none;border:0;width:auto}
 .site .site-header .frame{width:100%;height:auto}
 .site .site-header .frame>:not(.brand),.lead .cta,.site .hero-label,.motion-control{display:none}
 .site .site-header .brand span{font-size:38px}
 .site .site-header .brand img{width:50px;height:50px}
 .splash .front{min-height:630px;height:630px}
 .splash .lead{padding:70px 0 0}
 .splash .lead h1 {font-size:105px;margin:0 0 37px}
 .splash .lead p {font-size:29px;line-height:1.3;color:#e6e9f5;max-width:470px;font-weight:550}
 .splash .front .exhibit{--scope:.86}
 .splash .flight{bottom:10%;left:16%}
 .splash .flight img{width:162px;height:162px}
 `,
      })
      await page
        .locator('.phone-loop .jersey.latched')
        .last()
        .waitFor({ state: 'attached', timeout: 20000 })
      await page.waitForFunction(
        () => document.querySelectorAll('.phone-loop .jersey.latched').length === 4,
      )
      await page.locator('.motion-control').evaluate((b) => b.click())
      await page
        .locator('.lead p')
        .evaluate(
          (el, text) => (el.textContent = text),
          lang === 'es'
            ? 'Sortea parejas, rota los descansos y descubre con quién ganas más.'
            : 'Draw teams, track scores and find your best partner.',
        )
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(550)
      const file = 'docs/screens/share-' + lang + '.jpg'
      await page.screenshot({ path: file, quality: 91, animations: 'disabled' })
      console.log(lang, statSync(file).size, 'bytes')
    }),
  )
} finally {
  await browser.close()
}
