import { shippedArt } from './kit-art.js'
import { inviteCopy } from './invite-copy.js'
import { paint } from '../src/design'
import { build } from 'vite'
import { zipSync, strToU8 } from 'fflate'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const str = (path: string) => readFileSync(path, 'utf8')
const data = (path: string, mime: string) =>
  'data:' + mime + ';base64,' + readFileSync(path).toString('base64')
const migrations = readdirSync('migrations')
  .filter((n) => /^\d+.*\.sql$/.test(n))
  .sort()
  .map((file) => {
    const statements = str('migrations/' + file)
      .replaceAll('--> statement-breakpoint', '')
      .trim()
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
    assert(
      statements.every((s) => /^(CREATE (?:UNIQUE )?(?:INDEX|TABLE)|ALTER TABLE)\s/i.test(s)),
      'Review new SQL before packaging the browser installer.',
    )
    return { file, statements }
  })
const marker = 'PADelRiOT_BROWSER_DIGEST_PLACEHOLDER'
const inline: Record<string, string> = {
  '/favicon.svg': data('public/favicon.svg', 'image/svg+xml'),
  '/racket-on-dark.svg': data('public/racket-on-dark.svg', 'image/svg+xml'),
  '/racket-on-light.svg': data('public/racket-on-light.svg', 'image/svg+xml'),
  '/wordmark-line-on-dark.svg': data('public/wordmark-line-on-dark.svg', 'image/svg+xml'),
  '/wordmark-line-on-light.svg': data('public/wordmark-line-on-light.svg', 'image/svg+xml'),
  '/fonts/variable-dm-sans.woff2': data('public/fonts/variable-dm-sans.woff2', 'font/woff2'),
  '/fonts/anton.woff2': data('public/fonts/anton.woff2', 'font/woff2'),
}
async function bundle(entry: string, server = false) {
  const result = await build({
    root: process.cwd(),
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: 'error',
    define: server
      ? {
          __RIOT_PACK_DIGEST__: JSON.stringify(marker),
          __RIOT_D1_MIGRATIONS__: JSON.stringify(migrations),
        }
      : { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      inviteCopy(),
      {
        name: 'kit-fonts',
        enforce: 'pre',
        transform(code, id) {
          if (id === resolve('src/common.css')) {
            for (const [name, url] of Object.entries(inline)) code = code.replaceAll(name, url)
            return code
          }
        },
      },
    ],
    build: {
      write: false,
      target: 'es2022',
      minify: 'oxc',
      cssCodeSplit: false,
      lib: {
        entry: resolve(entry),
        formats: [server ? 'es' : 'iife'],
        name: 'RiotKit',
        fileName: 'kit',
      },
    },
  })
  const built = Array.isArray(result) ? result[0] : result
  if (!('output' in built)) throw Error('Expected one bundle')
  const script = built.output.find((f) => f.type === 'chunk')
  const style = built.output.find((f) => f.type === 'asset')
  assert.ok(
    script && script.imports.length === 0 && built.output.length === (server ? 1 : 2),
    'Unexpected output in self-contained package',
  )
  return { js: script.code, css: String(style?.source || '') }
}
const worker = await bundle('server/pages.ts', true)
assert.equal(worker.js.split(marker).length, 2, 'Digest must occur exactly once in the private Worker.')
assert(!worker.js.includes('node:crypto'), 'Pages package should use Web APIs')
const files: Record<string, Uint8Array> = {}
const add = (path: string) => {
  files[path] = readFileSync('dist/' + path)
}
// Explicit list, never package the whole project, site or deployment folders.
for (const f of [
  '_headers',
  'index.html',
  'invite-preview.png',
  'logo.svg',
  'favicon.ico',
  'favicon.svg',
  'racket-on-dark.svg',
  'racket-on-light.svg',
  'wordmark-line-on-dark.svg',
  'wordmark-line-on-light.svg',
  'wordmark-stacked-on-dark.svg',
  'icon-maskable-512.png',
  'badge-96.png',
  'club.webp',
  'ball.webp',
  'icon-192.png',
  'icon-512.png',
  'touch.png',
  'riot.webmanifest',
  'alerts.js',
  'boot.js',
  'notices.txt',
  'reader/read.js',
  'reader/tesseract-core-lstm.js',
  'reader/tesseract-core-lstm.wasm',
  'reader/court.bin',
  'fonts/anton.woff2',
  'fonts/variable-dm-sans.woff2',
  'fonts/anton-OFL.txt',
  'fonts/variable-dm-sans-OFL.txt',
])
  add(f)
for (const f of readdirSync('dist/assets')) {
  assert(
    /^[a-zA-Z0-9_-]+\.(?:css|js)$/.test(f) || shippedArt(f, readFileSync('dist/assets/' + f)),
    'Unexpected static asset ' + f,
  )
  add('assets/' + f)
}
files['_worker.js'] = strToU8(worker.js)
files['_routes.json'] = strToU8(JSON.stringify({ version: 1, include: ['/', '/api/*'], exclude: [] }))
const archive = Buffer.from(zipSync(files, { level: 7 })).toString('base64')
const kit = await bundle('installer/kit.tsx')
const js = Object.entries(inline)
  .reduce((code, [path, content]) => code.replaceAll(path, content), kit.js)
  .replace(/<\/script/gi, '<\\/script')
  .replaceAll('\r\n', '\n')
const hash = createHash('sha256').update(js).digest('base64')
const licences = [
  'LICENSE',
  'public/notices.txt',
  'public/fonts/anton-OFL.txt',
  'public/fonts/variable-dm-sans-OFL.txt',
  'node_modules/fflate/LICENSE',
]
  .map(str)
  .join('\n\n')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
const html = `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="robots" content="noindex,nofollow">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">
  <meta name="theme-color" content="${paint.night}">
  <link rel="icon" href="${inline['/favicon.svg']}">
  <title>Install Padel Riot · Cloudflare</title>
  <style>${kit.css}</style>
</head>
<body>
  <template id="app-pack">${archive}</template>
  <div id="kit"><noscript>Open this file in a browser with JavaScript enabled.</noscript></div>
  <pre id="notices">${licences}</pre>
  <script>${js}</script>
</body>
</html>`
mkdirSync('build/installer', { recursive: true })
writeFileSync('build/installer/cloudflare.html', html)
console.log(
  'Offline Cloudflare installer ready · ' +
    Object.keys(files).length +
    ' files · ' +
    Buffer.byteLength(html) +
    ' bytes',
)
