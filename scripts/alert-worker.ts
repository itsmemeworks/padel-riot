import { shippedArt } from './kit-art.js'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import type { Plugin } from 'vite'

// A background alert contains only the headline. Include just those labels
// in the classic worker so a closed app never needs another network request.
export const headings = [
  'You’re playing. See who you’re with.',
  'You’re in. Come and meet everyone.',
  'There’s a new booking. Are you in?',
  'This is the test. It got here.',

  'Your squad has an update',
  'Roster changed',
  'Match chat',
  '{0} is on!',
  'Season closed',
  '{0} · {1}',
  'History added',
  'Availability check',
  'Booking updated',
  'New match',
  'Reserve place open',
  'Result removed',
  'Match cancelled',
  'Line-up changed',
  '{0} is in',
  '{0} can’t play',
  'The four are locked',
  'You’re playing!',
  'You’re resting this one.',
  'You’re resting this one. Want to be on standby?',
  'Teams are locked',
  'Your call',
  'Score posted',
  'Score challenged',
  'Score confirmed',
  '{0} in match chat',
  'Join request',
  'You’re in!',
  'A new device joined',
  '{0} joined',
  'Admin handover',
  'New organiser',
  'Your test alert arrived',
]

export function alertScript(files: string[] = []) {
  const tables: Record<string, Record<string, string>> = {}
  for (const file of readdirSync('src/locales').filter((f) => /^[a-z]{2}\.json$/.test(f))) {
    const words = JSON.parse(readFileSync('src/locales/' + file, 'utf8'))
    tables[file.slice(0, 2)] = Object.fromEntries(headings.map((h) => [h, words[h] || h]))
  }
  const key = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 16)
  return readFileSync('src/alerts.js', 'utf8')
    .replace('/* FILES */ []', () => JSON.stringify(files))
    .replace("/* BUILD */ 'dev'", () => JSON.stringify(key))
    .replace('/* HEADINGS */ {}', () => JSON.stringify(tables))
}

export function alertWorker(): Plugin {
  return {
    name: 'riot-alert-worker',
    // Vite removes the JS placeholders for CSS-only chunks after regular
    // bundle hooks. One missing path would reject the entire offline cache.
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const files = Object.keys(bundle)
          .filter((path) => {
            if (/^assets\/[\w-]+\.(js|css)$/.test(path)) return true
            const file = bundle[path]
            return (
              path.startsWith('assets/') &&
              file.type === 'asset' &&
              shippedArt(path.slice(7), file.source)
            )
          })
          .sort()
          .map((path) => '/' + path)
        this.emitFile({ type: 'asset', fileName: 'alerts.js', source: alertScript(files) })
      },
    },
    configureServer(server) {
      server.middlewares.use('/alerts.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript')
        res.end(alertScript())
      })
    },
  }
}
