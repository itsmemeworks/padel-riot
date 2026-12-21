import { build } from 'vite'
import { languages } from '../src/language.js'
import { sourceForBuild, deployForBuild, upstream, website } from '../shared/source.js'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
const root = process.cwd()
const publicPage = process.argv.includes('--website')
const target = publicPage ? 'build/website' : 'build/demo'
const out = resolve(target, 'index.html')
const str = (p: string) => readFileSync(resolve(root, p), 'utf8')
const inline = (f: string, mime: string) =>
  'data:' + mime + ';base64,' + readFileSync(resolve(root, 'public', f)).toString('base64')
const files = {
  '/ball.webp': inline('ball.webp', 'image/webp'),
  '/club.webp': inline('club.webp', 'image/webp'),
  '/logo.svg': inline('logo.svg', 'image/svg+xml'),
  '/fonts/anton.woff2': inline('fonts/anton.woff2', 'font/woff2'),
  '/fonts/variable-dm-sans.woff2': inline('fonts/variable-dm-sans.woff2', 'font/woff2'),
}

// Align by key, never file order. Each new language only adds its translated
// column to the standalone HTML. This also keeps installation fully offline.
function offlineCopy() {
  const keys = Object.keys(JSON.parse(str('src/locales/es.json')))
  const columns: Record<string, string[]> = {}
  for (const code of Object.keys(languages)) {
    if (code === 'en') continue
    const words = JSON.parse(str('src/locales/' + code + '.json'))
    columns[code] = keys.map((key) => {
      if (typeof words[key] !== 'string') throw new Error('Missing ' + code + ' translation for ' + key)
      return words[key]
    })
  }
  return { keys, columns }
}

// Keep CSS asset resolution offline too. This build has its own entry
// point, so live login and squad requests never enter the module graph.
const plugin = {
  name: 'riot-inline-fonts',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (id !== resolve(root, 'src/common.css')) return
    for (const [url, file] of Object.entries(files)) code = code.replaceAll(url, file)
    return code
  },
}
const built = await build({
  root,
  configFile: false,
  envFile: false,
  publicDir: false,
  logLevel: 'error',
  define: {
    __RIOT_STANDALONE__: 'true',
    __RIOT_COPY__: JSON.stringify(offlineCopy()),
    __RIOT_SOURCE_URL__: JSON.stringify(
      sourceForBuild(process.env.VITE_RIOT_SOURCE_URL) || (publicPage ? upstream : ''),
    ),
    __RIOT_DEPLOY_URL__: JSON.stringify(publicPage ? deployForBuild() : ''),
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [plugin],
  build: {
    write: false,
    cssCodeSplit: false,
    minify: 'oxc',
    lib: {
      entry: resolve(root, 'src/standalone.tsx'),
      name: 'PadelRiotDemo',
      fileName: 'demo',
      formats: ['iife'],
    },
  },
})
const result = Array.isArray(built) ? built[0] : built
if (!('output' in result)) throw Error('Expected a single file build.')
const assets = result.output
const chunk = assets.find((o) => o.type === 'chunk')
const style = assets.find((o) => o.fileName.endsWith('.css'))
if (!chunk || !style || style.type !== 'asset' || assets.length !== 2)
  throw Error('Unexpected files in demo build')
let js = chunk.code,
  css = String(style.source)
for (const [url, file] of Object.entries(files)) {
  js = js.replaceAll(url, file)
  css = css.replaceAll(url, file)
}
for (const marker of [
  '/api/riot',
  '/alerts.js',
  'requestPermission(',
  'setupHash',
  'sourceMappingURL=',
]) {
  if (js.includes(marker)) throw Error('Unexpected live capability in the standalone demo: ' + marker)
}
js = js.replace(/<\/script/gi, '<\\/script').replaceAll('\r\n', '\n')
const hash = createHash('sha256').update(js).digest('base64')
const notes = [
  'LICENSE',
  'public/notices.txt',
  'public/fonts/anton-OFL.txt',
  'public/fonts/variable-dm-sans-OFL.txt',
]
  .map(str)
  .join('\n\n')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
const title = publicPage
  ? 'Padel Riot · A padel league for your mates'
  : 'Padel Riot · Play the offline demo'
const description =
  'Draw teams, rotate the bench and settle the score. Join the free Cloud beta, host your own padel league or try 96 matches with the Thursday Club.'
const metadata = publicPage
  ? `
<link rel="canonical" href="${website}">
<meta name="description" content="${description}">
<meta property="og:title" content="${title}">
<meta property="og:type" content="website">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${website}">
<meta property="og:image" content="${website}cover.png">
<meta property="og:image:alt" content="The Thursday Club reveals its teams in Padel Riot">
<meta name="twitter:card" content="summary_large_image">`
  : '<meta name="robots" content="noindex,nofollow">'
const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${metadata}
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'sha256-${hash}'; img-src data: blob:; media-src blob:; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="#0a0c10">
<title>${title}</title>
<link rel="icon" href="${files['/logo.svg']}">
<style>${css}</style>
</head>
<body><div id="root"></div><noscript>Open this demo in a browser with JavaScript enabled.</noscript>
<template id="notices"><pre>${notes}</pre></template>
<script>${js}</script></body></html>`
mkdirSync(target, { recursive: true })
if (publicPage) writeFileSync(resolve(target, 'cover.png'), readFileSync('docs/screens/cover.png'))
writeFileSync(out, html)
console.log('Static build at ' + target + '/index.html ·', Buffer.byteLength(html), 'bytes')
