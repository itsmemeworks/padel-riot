import { build } from 'vite'
import { sourceForBuild } from '../shared/source.js'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
const root = process.cwd()
const out = resolve('build/demo/index.html')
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
    __RIOT_SOURCE_URL__: JSON.stringify(sourceForBuild(process.env.VITE_RIOT_SOURCE_URL)),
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
const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'sha256-${hash}'; img-src data: blob:; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="#0a0c10">
<title>Padel Riot · Play the offline demo</title>
<link rel="icon" href="${files['/logo.svg']}">
<style>${css}</style>
</head>
<body><div id="root"></div><noscript>Open this demo in a browser with JavaScript enabled.</noscript>
<template id="notices"><pre>${notes}</pre></template>
<script>${js}</script></body></html>`
mkdirSync('build/demo', { recursive: true })
writeFileSync(out, html)
console.log('Standalone demo built at build/demo/index.html ·', Buffer.byteLength(html), 'bytes')
