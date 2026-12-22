import { readFileSync, readdirSync } from 'node:fs'
import type { Plugin } from 'vite'

// A background alert contains only the headline. Include just those labels
// in the classic worker so a closed app never needs another network request.
export const headings = [
  'Your squad has an update',
  'Roster changed',
  'Match chat',
  '{0} is on!',
  'Season closed',
  '{0} · {1}',
  'History added',
  'Availability check',
  'Booking updated',
  'Result removed',
  'Match cancelled',
  'Line-up changed',
  '{0} is in',
  '{0} can’t play',
  'The four are locked',
  'Teams are locked',
  'Your call',
  'Score posted',
  'Score challenged',
  'Score confirmed',
  '{0} in match chat',
  'Join request',
  'A new device joined',
  '{0} joined',
  'Admin handover',
  'New organiser',
  'Your test alert arrived',
]

export function alertScript() {
  const tables: Record<string, Record<string, string>> = {}
  for (const file of readdirSync('src/locales').filter((f) => /^[a-z]{2}\.json$/.test(f))) {
    const words = JSON.parse(readFileSync('src/locales/' + file, 'utf8'))
    tables[file.slice(0, 2)] = Object.fromEntries(headings.map((h) => [h, words[h] || h]))
  }
  return readFileSync('src/alerts.js', 'utf8').replace('/* HEADINGS */ {}', () => JSON.stringify(tables))
}

export function alertWorker(): Plugin {
  return {
    name: 'riot-alert-worker',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'alerts.js', source: alertScript() })
    },
    configureServer(server) {
      server.middlewares.use('/alerts.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript')
        res.end(alertScript())
      })
    },
  }
}
