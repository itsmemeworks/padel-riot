import { readFileSync, readdirSync } from 'node:fs'
import type { Plugin } from 'vite'
import { paint } from '../src/design.ts'
import { visibility } from '../src/visibility.ts'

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

// A signed-out privacy visit must not depend on the main JavaScript bundle,
// an API call or a language download. Keep one set of words in both renderers.
function withoutScript(cloud: boolean) {
  const names = {
    en: 'English',
    es: 'Español',
    it: 'Italiano',
    fr: 'Français',
    pt: 'Português',
    nl: 'Nederlands',
    de: 'Deutsch',
    sv: 'Svenska',
    da: 'Dansk',
    fi: 'Suomi',
  }
  const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const render = (lang: string, label: string) => {
    const words: Record<string, string> =
      lang === 'en' ? {} : JSON.parse(readFileSync('src/locales/' + lang + '.json', 'utf8'))
    const v = visibility((key) => esc(words[key] || key))
    const summary = [...v.audience, ...v.rules]
      .map(([heading, info]) => `<h3>${heading}</h3><p>${info}</p>`)
      .join('')
    const more = cloud
      ? `<p><a href="/about.html?lang=${lang}">${v.policy}</a></p>`
      : `<p>${v.owner}. ${v.local}.</p>`
    return `<details lang="${lang}"${lang === 'en' ? ' open' : ''}><summary>${label} · ${v.title}</summary><h2>${v.heading}</h2><p>${v.explanation}</p>${summary}${more}</details>`
  }
  return `<noscript><main id="about"><div><h1>Padel Riot</h1>${Object.entries(names)
    .map(([code, label]) => render(code, label))
    .join('')}</div></main></noscript>`
}

export function loadScreen(): Plugin {
  let cloud = false
  return {
    configResolved(config) {
      cloud = config.mode === 'cloud'
    },
    name: 'riot-load-screen',
    transformIndexHtml: (html) => ({
      html: html.replace('<div id="root"></div>', (root) => root + withoutScript(cloud)),
      tags: [{ tag: 'script', attrs: { src: '/boot.js', defer: true }, injectTo: 'head-prepend' }],
    }),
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
