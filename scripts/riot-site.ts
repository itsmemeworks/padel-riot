import { paint } from '../src/design'
import { build } from 'vite'
import { version } from '../shared/release.js'
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, rmSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { website, sourceForBuild, deployForBuild, upstream } from '../shared/source.js'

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
const copy = {
  en: {
    lang: 'en-GB',
    region: 'en_GB',
    path: '',
    title: 'Padel Riot · A padel league for your mates',
    description:
      'Draw teams, rotate who sits out and see who plays best together. Start your own private padel league or try 96 matches with the Thursday Club.',
    alt: 'Maya and Ruby play Liv and Zoe on a padel court.',
  },
  es: {
    lang: 'es',
    region: 'es_ES',
    path: 'es/',
    title: 'Padel Riot · Una liga de pádel entre amigos',
    description:
      'Sortea las parejas, reparte los descansos y descubre con quién ganas más. Crea tu liga privada de pádel o prueba la demo con 96 partidos.',
    alt: 'Maya y Ruby juegan contra Liv y Zoe en una pista de pádel.',
  },
}
export async function buildSite() {
  const root = resolve(prefix ? 'build/pages' : 'build/website')
  const tmp = resolve('build/riot-render')
  // Public pages are build-time snapshots. Nothing on the server renders a
  // visitor's state, handles a session or has access to a real squad.
  await build({
    ...options,
    build: { ssr: resolve('scripts/riot-home.tsx'), outDir: tmp, emptyOutDir: true },
  })
  const { render } = await import(pathToFileURL(resolve(tmp, 'riot-home.js')).href)
  const content = { en: render('en'), es: render('es') }
  rmSync(tmp, { recursive: true, force: true })
  const result = await build({
    ...options,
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
  const css = readFileSync(resolve(root, style.fileName), 'utf8').replaceAll(
    'url(/',
    'url(' + prefix + '/',
  )
  // The extracted CSS is small after compression. Inlining it lets browsers
  // show the first heading while the interactive code is still in flight.
  rmSync(resolve(root, style.fileName))
  if (/<\/style/i.test(css)) throw Error('Unexpected inline style boundary')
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
  for (const locale of ['en', 'es'] as const) {
    // Start the download in the head, but let the browser resolve :target
    // before the module arrives. Every scene can already be read, even on a
    // slow connection. The root precedes the script, and the script brings the
    // 3D court in later, once the page is idle.
    const { path, lang, region, title, description, alt } = copy[locale]
    const address = website + path
    const cover = 'share-' + locale + '.jpg'
    copyFileSync('docs/screens/' + cover, resolve(root, cover))
    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta name="padel-riot-version" content="${version}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'self'; img-src 'self' data: blob:; media-src blob:; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${address}">
<link rel="alternate" hreflang="en" href="${website}">
<link rel="alternate" hreflang="es" href="${website}es/">
<link rel="alternate" hreflang="x-default" href="${website}">
<meta property="og:title" content="${title}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Padel Riot">
<meta property="og:locale" content="${region}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${address}">
<meta property="og:image" content="${website}${cover}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${website}${cover}">
<meta name="theme-color" content="${paint.launch}">
<link rel="icon" href="${prefix}/logo.svg">
<link rel="preload" as="font" href="${prefix}/fonts/anton.woff2" type="font/woff2" crossorigin>
<link rel="preload" as="font" href="${prefix}/fonts/variable-dm-sans.woff2" type="font/woff2" crossorigin>
<link rel="modulepreload" href="${prefix}/${entry.fileName}">
<style>${css}</style>
</head>
<body>
<div id="root">${content[locale]}</div>
<script type="module" async src="${prefix}/${entry.fileName}"></script>
<template id="notices"><pre>${notes}</pre></template>
</body></html>`
    mkdirSync(resolve(root, path), { recursive: true })
    writeFileSync(resolve(root, path, 'index.html'), html)
    console.log(address, Buffer.byteLength(html), 'bytes')
  }
}
