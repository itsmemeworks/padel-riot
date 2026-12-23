import { designVariables } from '../src/design.ts'
// Keep the tester hand-off offline. Only the browser installer may personalise a ZIP.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { zipSync } from 'fflate'

const data = (name, type) =>
  'data:' + type + ';base64,' + readFileSync('public/' + name).toString('base64')
export function welcome(version) {
  assert.match(version, /^[0-9][a-zA-Z0-9.-]*$/)
  const template = readFileSync('installer/welcome.html', 'utf8')
  const html = template
    .replace('/* %%DESIGN%% */', designVariables(template))
    .replaceAll('%%LOGO%%', data('logo.svg', 'image/svg+xml'))
    .replace('%%WORDMARK%%', data('wordmark-line-on-dark.svg', 'image/svg+xml'))
    .replace('%%BALL%%', data('ball.webp', 'image/webp'))
    .replace('%%DM%%', data('fonts/variable-dm-sans.woff2', 'font/woff2'))
    .replace('%%ANTON%%', data('fonts/anton.woff2', 'font/woff2'))
    .replace('%%VERSION%%', version)
  assert.ok(!html.includes('%%'), 'Check missing artwork on the start page.')
  return html
}
export function organiserArchive(source, version) {
  const installer = readFileSync('build/installer/cloudflare.html')
  assert.ok(installer.includes('PADelRiOT_BROWSER_DIGEST_PLACEHOLDER'), 'Use a fresh installer.')
  const notices = [
    'LICENSE',
    'public/notices.txt',
    'public/fonts/anton-OFL.txt',
    'public/fonts/variable-dm-sans-OFL.txt',
    'node_modules/fflate/LICENSE',
  ]
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n\n')
  const base = 'Padel Riot - Organiser Kit/'
  return zipSync(
    {
      [base + 'START HERE.html']: Buffer.from(welcome(version)),
      [base + 'Kit/Practice.html']: readFileSync('build/demo/index.html'),
      [base + 'Kit/Cloudflare.html']: installer,
      [base + 'Kit/Licences.txt']: Buffer.from(notices),
      [base + 'Kit/Source.zip']: [source, { level: 0 }],
    },
    { level: 7 },
  )
}
