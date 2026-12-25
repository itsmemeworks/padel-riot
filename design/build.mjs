// Builds the live design page into build/design, or build/pages/design with --pages.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// tsx already brings esbuild with it, so this adds nothing to install.
const require = createRequire(import.meta.url)
export const esbuild = createRequire(require.resolve('tsx/package.json'))('esbuild')
export const here = fileURLToPath(new URL('.', import.meta.url))
export const options = {
  bundle: true,
  jsx: 'automatic',
  target: 'es2022',
  external: ['assets/*'],
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'error',
}

export async function build(out) {
  rmSync(out, { recursive: true, force: true })
  mkdirSync(join(out, 'assets/brand'), { recursive: true })
  await esbuild.build({
    ...options,
    entryPoints: [join(here, 'page/main.tsx')],
    minify: true,
    format: 'iife',
    outfile: join(out, 'app.js'),
  })
  cpSync(join(here, 'assets'), join(out, 'assets'), { recursive: true })
  // The fonts, the logo and the invite's picture belong to the app. There's one copy of each, in public/.
  const shared = join(here, '../public')
  for (const font of ['anton.woff2', 'variable-dm-sans.woff2'])
    cpSync(join(shared, 'fonts', font), join(out, 'assets/fonts', font))
  for (const logo of [
    'favicon.svg',
    'invite-preview.png',
    'racket-on-dark.svg',
    'racket-on-light.svg',
    'wordmark-line-on-dark.svg',
    'wordmark-line-on-light.svg',
    'wordmark-stacked-on-dark.svg',
  ])
    cpSync(join(shared, logo), join(out, 'assets/brand', logo))
  writeFileSync(
    join(out, 'index.html'),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Padel Riot design</title><meta property="og:title" content="Padel Riot design"><meta property="og:description" content="Every screen, on every device, in one place."><meta property="og:image" content="https://itsmemeworks.github.io/padel-riot/share-en.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="assets/brand/favicon.svg"><link rel="stylesheet" href="app.css"></head><body><div id="root"></div><script src="app.js"></script></body></html>\n`,
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = resolve(
    here,
    '..',
    process.argv.includes('--pages') ? 'build/pages/design' : 'build/design',
  )
  await build(out)
  console.log('Open ' + join(out, 'index.html'))
}
