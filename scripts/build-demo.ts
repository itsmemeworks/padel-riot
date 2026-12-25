import { inviteCopy } from './invite-copy.js'
import { paint } from '../src/design'
import { build } from 'vite'
import { version } from '../shared/release.js'
import { sourceForBuild } from '../shared/source.js'
import { buildSite } from './riot-site.js'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
const root = process.cwd()
if (process.argv.includes('--website')) {
  await buildSite()
} else {
  const { languages } = await import('../src/language.js')
  const target = 'build/demo'
  const out = resolve(target, 'index.html')
  const str = (p: string) => readFileSync(resolve(root, p), 'utf8')
  const inline = (f: string, mime: string) =>
    'data:' + mime + ';base64,' + readFileSync(resolve(root, 'public', f)).toString('base64')
  const files = {
    '/ball.webp': inline('ball.webp', 'image/webp'),
    '/club.webp': inline('club.webp', 'image/webp'),
    '/favicon.svg': inline('favicon.svg', 'image/svg+xml'),
    '/racket-on-dark.svg': inline('racket-on-dark.svg', 'image/svg+xml'),
    '/racket-on-light.svg': inline('racket-on-light.svg', 'image/svg+xml'),
    '/wordmark-line-on-dark.svg': inline('wordmark-line-on-dark.svg', 'image/svg+xml'),
    '/wordmark-line-on-light.svg': inline('wordmark-line-on-light.svg', 'image/svg+xml'),
    '/wordmark-stacked-on-dark.svg': inline('wordmark-stacked-on-dark.svg', 'image/svg+xml'),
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
        if (typeof words[key] !== 'string')
          throw new Error('Missing ' + code + ' translation for ' + key)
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
      __RIOT_CLOUD__: 'false',
      __RIOT_FREE_BETA__: 'true',
      __RIOT_COPY__: JSON.stringify(offlineCopy()),
      __RIOT_SOURCE_URL__: JSON.stringify(sourceForBuild(process.env.VITE_RIOT_SOURCE_URL) || ''),
      __RIOT_DEPLOY_URL__: JSON.stringify(''),
      'process.env.NODE_ENV': '"production"',
    },
    plugins: [inviteCopy(), plugin],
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
  const title = 'Padel Riot · Play the offline demo'
  const metadata = '<meta name="robots" content="noindex,nofollow">'
  const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta name="padel-riot-version" content="${version}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${metadata}
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'sha256-${hash}'; img-src data: blob:; media-src blob:; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="${paint.launch}">
<title>${title}</title>
<link rel="icon" href="${files['/favicon.svg']}">
<style>${css}</style>
</head>
<body><div id="root"></div><noscript>Open this demo in a browser with JavaScript enabled.</noscript>
<template id="notices"><pre>${notes}</pre></template>
<script>${js}</script></body></html>`
  mkdirSync(target, { recursive: true })
  writeFileSync(out, html)
  console.log('Static build at ' + target + '/index.html ·', Buffer.byteLength(html), 'bytes')
}
