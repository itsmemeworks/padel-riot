// Assemble a public-only directory for the custom domains. Run from a clean checkout.
import { execFileSync } from 'node:child_process'
import { cpSync, readFileSync, copyFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
assert.equal(git('rev-parse', '--show-toplevel'), process.cwd())
const head = git('rev-parse', 'HEAD')
const clean = () =>
  assert.equal(git('status', '--porcelain'), '', 'Build the public site from a clean checkout.')
clean()
const website = JSON.parse(readFileSync('package.json', 'utf8')).homepage
assert.equal(website, 'https://padelriot.app/')
const out = resolve('build/front')
execFileSync(process.execPath, ['scripts/check-release.mjs'], { stdio: 'inherit' })
execFileSync(process.execPath, ['--import', 'tsx', 'scripts/build-demo.ts', '--website'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_RIOT_SOURCE_URL: website + 'padel-riot-source.zip' },
})
const html = readFileSync('build/website/index.html', 'utf8')
for (const expected of [
  website + 'padel-riot-source.zip',
  'https://cloud.padelriot.app/',
  "connect-src 'none'",
])
  assert.ok(html.includes(expected), expected)
assert.ok(!html.includes('https://beta.padelriot.app/'), 'Use the Cloud address for every new sign-up')
assert.ok(!html.includes('.workers.dev') && !html.includes('/api/riot'))
clean()
assert.equal(git('rev-parse', 'HEAD'), head)
rmSync(out, { force: true, recursive: true })
const spanish = readFileSync('build/website/es/index.html', 'utf8')
assert.ok(spanish.includes('href="https://cloud.padelriot.app/?lang=es#create"'))
assert.ok(spanish.includes('property="og:image" content="https://padelriot.app/share-es.jpg"'))
cpSync('build/website', out, { recursive: true })
copyFileSync('public/touch.png', out + '/touch.png')
git(
  'archive',
  '--format=zip',
  '--prefix=padel-riot/',
  '--output=' + out + '/padel-riot-source.zip',
  head,
)
console.log('Prepared the showcase and matching source from ' + head.slice(0, 12))
