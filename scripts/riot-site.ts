import { SKIES } from '../src/website/scenes'
import { build } from 'vite'
import { version } from '../shared/release.js'
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, rmSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { pagePath, siteLanguages, type SiteLanguage } from '../shared/pages'
import { website, sourceForBuild, deployForBuild, upstream } from '../shared/source.js'
import { assistantNotes, structuredData } from './riot-facts'
import type { Page } from './riot-home'

const prefix = process.argv.includes('--pages') ? '/padel-riot' : ''
const definitions = {
  __RIOT_MOUNT__: JSON.stringify(prefix),
  __RIOT_STANDALONE__: 'true',
  __RIOT_CLOUD__: 'false',
  __RIOT_FREE_BETA__: 'true',
  __RIOT_SOURCE_URL__: JSON.stringify(sourceForBuild(process.env.VITE_RIOT_SOURCE_URL) || upstream),
  __RIOT_DEPLOY_URL__: JSON.stringify(deployForBuild()),
  'process.env.NODE_ENV': '"production"',
}
/** Where this copy of the site keeps its pictures. */
const home = prefix ? 'https://itsmemeworks.github.io' + prefix + '/' : website
const options = {
  configFile: false as const,
  envFile: false as const,
  publicDir: false as const,
  logLevel: 'error' as const,
  define: definitions,
  // The public demo always uses the full dictionaries. Point the app's
  // invite-only imports at those same modules so no orphan files are emitted.
  resolve: { alias: [{ find: /\.json\?invite(?:&.*)?$/, replacement: '.json' }] },
}
/** What the browser and the link previews call each language. */
const tags: Record<SiteLanguage, [lang: string, region: string]> = {
  en: ['en-GB', 'en_GB'],
  es: ['es', 'es_ES'],
  it: ['it', 'it_IT'],
  fr: ['fr', 'fr_FR'],
  pt: ['pt', 'pt_PT'],
  nl: ['nl', 'nl_NL'],
  de: ['de', 'de_DE'],
  sv: ['sv', 'sv_SE'],
  da: ['da', 'da_DK'],
  fi: ['fi', 'fi_FI'],
}
const alternates = siteLanguages
  .map((code) => `<link rel="alternate" hreflang="${code}" href="${website}${pagePath(code)}">`)
  .concat(`<link rel="alternate" hreflang="x-default" href="${website}">`)
  .join('\n')
export async function buildSite() {
  const root = resolve(prefix ? 'build/pages' : 'build/website')
  const tmp = resolve('build/riot-render')
  // Public pages are build-time snapshots. Nothing on the server renders a
  // visitor's state, handles a session or has access to a real squad.
  await build({
    ...options,
    build: { ssr: resolve('scripts/riot-home.tsx'), outDir: tmp, emptyOutDir: true },
  })
  const { render }: { render: (lang: SiteLanguage) => Page } = await import(
    pathToFileURL(resolve(tmp, 'riot-home.js')).href
  )
  const pages = siteLanguages.map((lang) => [lang, render(lang)] as const)
  rmSync(tmp, { recursive: true, force: true })
  const result = await build({
    ...options,
    // Vite imports in the app demo (including the court plates) must use
    // the same mount as the HTML, even on a nested language page.
    base: prefix + '/',
    build: {
      outDir: root,
      emptyOutDir: true,
      cssCodeSplit: false,
      modulePreload: false,
      rolldownOptions: {
        input: resolve('src/showcase.tsx'),
        output: {
          entryFileNames: 'assets/site-[hash].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/site-[hash][extname]',
        },
      },
    },
  })
  if (Array.isArray(result) || !('output' in result)) throw Error('Expected a single web build')
  const files = result.output
  const entry = files.find((f) => f.type === 'chunk' && f.isEntry)
  const style = files.find((f) => f.fileName.endsWith('.css'))
  if (
    !entry ||
    !style ||
    !files.some((f) => f.type === 'chunk' && f.isDynamicEntry && f.name === 'Demo')
  )
    throw Error('Expected an on-demand demo')
  for (const f of files) {
    if (f.type !== 'chunk') continue
    for (const key of [
      '/api/riot',
      '/alerts.js',
      'requestPermission(',
      'setupHash',
      'sourceMappingURL=',
    ]) {
      if (f.code.includes(key)) throw Error('Unexpected live capability in ' + f.fileName + ' ' + key)
    }
  }
  for (const file of [
    'logo.svg',
    'favicon.svg',
    'favicon.ico',
    'touch.png',
    'icon-192.png',
    'icon-512.png',
    'racket-on-dark.svg',
    'racket-on-light.svg',
    'wordmark-line-on-dark.svg',
    'wordmark-line-on-light.svg',
    'wordmark-stacked-on-dark.svg',
    'ball.webp',
    'club.webp',
    'fonts/variable-dm-sans.woff2',
    'fonts/anton.woff2',
  ]) {
    const output = resolve(root, file)
    mkdirSync(dirname(output), { recursive: true })
    copyFileSync(file === 'club.webp' ? 'docs/screens/portraits.webp' : 'public/' + file, output)
  }
  copyFileSync('docs/screens/cover.png', resolve(root, 'cover.png'))
  // Vite prefixes imported art. Root-relative public files (fonts, logos)
  // still need the mirror prefix, exactly once.
  const css = readFileSync(resolve(root, style.fileName), 'utf8').replaceAll(
    /url\((\/[^)]*)\)/g,
    (value, path: string) => (path.startsWith(prefix + '/') ? value : 'url(' + prefix + path + ')'),
  )
  // The extracted CSS is small after compression. Inlining it lets browsers
  // show the first heading while the interactive code is still in flight.
  rmSync(resolve(root, style.fileName))
  if (/<\/style/i.test(css)) throw Error('Unexpected inline style boundary')
  // One small, hash-authorised script lets a visitor submit the static
  // offer while all of the larger assets are still loading.
  const initial = await build({
    ...options,
    build: {
      write: false,
      rolldownOptions: { input: resolve('src/website/early.ts'), output: { format: 'iife' } },
    },
  })
  if (Array.isArray(initial) || !('output' in initial)) throw Error('Expected a static offer')
  const [first] = initial.output
  if (initial.output.length !== 1 || first.type !== 'chunk' || /<\/script/i.test(first.code))
    throw Error('Unexpected offer script boundary')
  const before = first.code.replaceAll('\r\n', '\n')
  const hash = createHash('sha256').update(before).digest('base64')
  const notes = [
    'LICENSE',
    'public/notices.txt',
    'public/fonts/anton-OFL.txt',
    'public/fonts/variable-dm-sans-OFL.txt',
  ]
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n\n')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
  for (const [locale, page] of pages) {
    // Start the download in the head, but let the browser resolve :target
    // before the module arrives. Every scene can already be read, even on a
    // slow connection. The root precedes the script, and the script brings the
    // 3D court in later, once the page is idle.
    const path = pagePath(locale)
    const [lang, region] = tags[locale]
    const { title, description, alt } = page
    const address = website + path
    const picture = 'share-' + locale + '.jpg'
    copyFileSync('docs/screens/' + picture, resolve(root, picture))
    // Chat apps keep a picture for weeks. A new one gets a new address.
    const cover =
      home +
      picture +
      '?v=' +
      createHash('sha256')
        .update(readFileSync(resolve(root, picture)))
        .digest('hex')
        .slice(0, 8)
    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta name="padel-riot-version" content="${version}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'self' 'sha256-${hash}'; img-src 'self' data: blob:; media-src blob:; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${address}">
${alternates}
<meta property="og:title" content="${title}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Padel Riot">
<meta property="og:locale" content="${region}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${address}">
<meta property="og:image" content="${cover}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image:alt" content="${alt}">
<meta name="twitter:image" content="${cover}">
<meta name="theme-color" content="${SKIES.lime}">
<meta name="application-name" content="Padel Riot">
<meta name="apple-mobile-web-app-title" content="Padel Riot">
<link rel="icon" href="${prefix}/favicon.ico" sizes="48x48">
<link rel="icon" href="${prefix}/favicon.svg" type="image/svg+xml" sizes="any">
<link rel="icon" href="${prefix}/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${prefix}/touch.png">
<link rel="preload" as="font" href="${prefix}/fonts/anton.woff2" type="font/woff2" crossorigin>
<link rel="preload" as="font" href="${prefix}/fonts/variable-dm-sans.woff2" type="font/woff2" crossorigin>
<link rel="modulepreload" href="${prefix}/${entry.fileName}">
<script type="application/ld+json">${structuredData(page, locale, lang, cover)}</script>
<script>${before}</script>
<style>${css}</style>
</head>
<body>
<div id="root">${page.html}</div>
<script type="module" async src="${prefix}/${entry.fileName}"></script>
<template id="notices"><pre>${notes}</pre></template>
</body></html>`
    mkdirSync(resolve(root, path), { recursive: true })
    writeFileSync(resolve(root, path, 'index.html'), html)
    console.log(address, Buffer.byteLength(html), 'bytes')
  }
  writeFileSync(resolve(root, 'llms.txt'), assistantNotes(pages[0][1], pages))
}
