import { readFileSync, readdirSync } from 'node:fs'
import type { Plugin } from 'vite'
import { paint } from '../src/design'

// The recovery script has to work even if the main module or language file fails.
const labels = [
  'Padel Riot couldn’t open.',
  'Check your connection and try again. You can stay on this link.',
  'Reload app',
]
function rescueScript() {
  const strings: Record<string, string[]> = { en: labels }
  for (const file of readdirSync('src/locales').filter((f) => /^[a-z]{2}\.json$/.test(f))) {
    const words = JSON.parse(readFileSync('src/locales/' + file, 'utf8'))
    strings[file.slice(0, 2)] = labels.map((label) => {
      if (!words[label]) throw new Error('Missing load screen translation in ' + file)
      return words[label]
    })
  }
  return readFileSync('src/boot.js', 'utf8')
    .replace('/* COLOURS */ {}', JSON.stringify({ chalk: paint.chalk, night: paint.night }))
    .replace('/* TRANSLATIONS */ {}', () => JSON.stringify(strings))
}

export function loadScreen(): Plugin {
  return {
    name: 'riot-load-screen',
    transformIndexHtml: () => [
      { tag: 'script', attrs: { src: '/boot.js', defer: true }, injectTo: 'head-prepend' },
    ],
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'boot.js', source: rescueScript() })
    },
    configureServer(server) {
      server.middlewares.use('/boot.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript')
        res.end(rescueScript())
      })
    },
  }
}
