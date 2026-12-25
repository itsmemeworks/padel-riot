// Redraws the pictures people see when a link is shared: one for the website in
// each language, one for invitations, and the picture in the README.
//   npm run build:website && node --import tsx scripts/riot-covers.ts
// Everything comes from this folder. No live squad, cookies or outside requests.
import { chromium } from 'playwright'
import { build } from 'vite'
// Wrangler brings this one along.
import sharp from 'sharp'
import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { siteLanguages } from '../shared/pages'
import { website } from '../shared/source.js'
import { previewLanguage, tr } from '../src/language'
import { terms } from '../src/website/launch'
import type { Words } from './posters/poster'

const only = process.argv.slice(2)
const SIZE = { width: 1200, height: 630 }
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
const words = (lang: (typeof siteLanguages)[number]): Words => {
  previewLanguage(
    lang,
    lang === 'en'
      ? {}
      : { ...read(`src/locales/${lang}.json`), ...read(`src/website/locales/${lang}.json`) },
  )
  return {
    title: tr('Your own') + ' ' + tr('padel league.'),
    offer: terms.offer(),
  }
}
await build({
  configFile: false,
  envFile: false,
  publicDir: false,
  logLevel: 'error',
  resolve: { alias: [{ find: /\.json\?invite(?:&.*)?$/, replacement: '.json' }] },
  define: {
    __RIOT_MOUNT__: '""',
    __RIOT_STANDALONE__: 'true',
    __RIOT_CLOUD__: 'false',
    __RIOT_FREE_BETA__: 'true',
    __RIOT_SOURCE_URL__: '""',
    __RIOT_DEPLOY_URL__: '""',
  },
  build: {
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    outDir: resolve('build/posters'),
    target: 'esnext',
    rolldownOptions: {
      input: resolve('scripts/posters/poster.ts'),
      output: { entryFileNames: 'poster.js', assetFileNames: 'poster[extname]', codeSplitting: false },
    },
  },
})
const browser = await chromium.launch({
  ...(process.env.RIOT_CHROME ? { channel: 'chrome' } : {}),
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
async function open(folder: string, size: { width: number; height: number }, sharp = 1) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: sharp, locale: 'en-GB' })
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url())
    if (url.protocol === 'data:' || url.protocol === 'blob:') return r.continue()
    if (url.origin + '/' !== website || url.pathname.includes('%')) return r.abort()
    const file = url.pathname.slice(1)
    if (folder === 'posters' && !file)
      return r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><link rel="stylesheet" href="/poster.css"><div id="root"></div><script type="module" src="/poster.js"></script>',
      })
    const shared = folder === 'posters' && !file.startsWith('poster.')
    return r.fulfill({
      path: resolve(shared ? 'build/website' : 'build/' + folder, file || 'index.html'),
    })
  })
  return page
}
/** Drawn at twice the size and shrunk, so thin lines on the court stay clean. */
async function shoot(file: string, copy: Words | null) {
  const poster = await open('posters', SIZE, 2)
  await poster.goto(website + '#' + encodeURIComponent(JSON.stringify(copy)))
  await poster.locator('.rw-court').waitFor()
  await poster.evaluate(() => document.fonts.ready)
  await poster.waitForTimeout(2500)
  const large = (await poster.screenshot()).toString('base64')
  await poster.close()
  const print = await browser.newPage({ viewport: SIZE })
  await print.setContent(
    `<body style="margin:0"><img style="display:block;width:1200px" src="data:image/png;base64,${large}">`,
  )
  await print.locator('img').evaluate((img: HTMLImageElement) => img.decode())
  if (file.endsWith('.jpg')) await print.screenshot({ path: file, type: 'jpeg', quality: 88 })
  // Some chat apps skip a heavy picture. A flat design loses nothing in 96 colours.
  else
    await sharp(await print.screenshot())
      .png({ palette: true, colours: 96, dither: 0.5, effort: 10 })
      .toFile(file)
  await print.close()
  console.log(file, statSync(file).size, 'bytes')
}
const jobs: [string, () => Promise<void>][] = [
  ...siteLanguages.map((lang): [string, () => Promise<void>] => [
    'share-' + lang,
    () => shoot(`docs/screens/share-${lang}.jpg`, words(lang)),
  ]),
  ['invite', () => shoot('public/invite-preview.png', null)],
  [
    'cover',
    async () => {
      const page = await open('website', { width: 1300, height: 821 })
      await page.goto(website)
      await page.locator('.rw:not([data-flat]) .rw-stage canvas').waitFor({ timeout: 20000 })
      await page.evaluate(() => document.fonts.ready)
      // The night has played out and the score is up.
      await page.locator('.rw-news', { hasText: '6–4' }).waitFor({ timeout: 60000 })
      await page.waitForTimeout(1400)
      await page.screenshot({ path: 'docs/screens/cover.png' })
      await page.close()
      console.log('docs/screens/cover.png', statSync('docs/screens/cover.png').size, 'bytes')
    },
  ],
]
try {
  // One at a time: they all want the graphics card.
  for (const [name, job] of jobs) if (!only.length || only.includes(name)) await job()
} finally {
  await browser.close()
}
