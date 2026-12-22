// Regenerate the notices shipped with the web app from the locked production tree.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const read = (path) => readFileSync(path, 'utf8')
const entries = Object.entries(JSON.parse(read('package-lock.json')).packages)
  .filter(([dir, meta]) => dir && !meta.dev)
  .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
const section = entries.map(([dir, meta]) => {
  const file = readdirSync(dir).find((file) => /^licen[sc]e(\.(md|txt))?$/i.test(file))
  // The npm package ships only data. Include the original upstream data licence.
  const fallback =
    dir === 'node_modules/@tesseract.js-data/eng' && meta.version === '1.0.0'
      ? 'artwork/tessdata-LICENSE.txt'
      : undefined
  if (!file && !fallback) throw Error('Review the licence for ' + dir)
  const name = JSON.parse(read(join(dir, 'package.json'))).name
  const body = read(fallback ?? join(dir, file))
    .trim()
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '')
  return name + ' ' + meta.version + '\n' + '-'.repeat(52) + '\n' + body
})
const text =
  [
    'Padel Riot · Third-party notices',
    'Font licences are supplied separately in /fonts/anton-OFL.txt and /fonts/variable-dm-sans-OFL.txt.',
    'GitHub mark · @primer/octicons 19.44.0\n' + read('artwork/octicons-LICENSE.txt').trim(),
    ...section,
  ].join('\n\n') + '\n'
const out = 'public/notices.txt'
if (process.argv.includes('--check')) {
  if (read(out) !== text) throw Error('Refresh third-party notices with npm run notices.')
} else writeFileSync(out, text)
console.log('Verified notices for ' + section.length + ' runtime packages.')
