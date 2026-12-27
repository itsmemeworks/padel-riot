// Inspect what will go into a source archive. Works in a plain unpacked ZIP too.
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, existsSync, lstatSync } from 'node:fs'
import { dirname, relative, resolve, join, sep } from 'node:path'
import assert from 'node:assert/strict'

const omitted = new Set([
  'node_modules',
  'build',
  'dist',
  '.wrangler',
  'test-results',
  'playwright-report',
])
function walk(dir = '.') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const name = join(dir, entry.name)
    return entry.isDirectory() ? (omitted.has(entry.name) ? [] : walk(name)) : [name]
  })
}
const paths = existsSync('.git')
  ? execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean)
  : walk()
const files = new Set(paths.map((file) => file.split(sep).join('/')))
const read = (name) => readFileSync(name, 'utf8')
for (const path of walk('public'))
  assert.doesNotMatch(path, /\.squad\.json$/i, 'Keep private squad packs outside public/.')
const manifest = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
assert.equal(manifest.private, true)
const upstream = manifest.repository.url.replace(/^git\+/, '').replace(/\.git$/, '')
const template = 'https://deploy.workers.cloudflare.com/?url=' + upstream
assert.match(upstream, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/)
for (const doc of ['README.md', 'docs/cloudflare.md']) {
  assert.ok(read(doc).includes('](' + template + ')'), doc + ' needs the project deploy button.')
}
assert.ok(read('SECURITY.md').includes('](' + upstream + '/security/advisories/new)'))
assert.ok(read('shared/source.ts').includes("upstream = '" + upstream + "'"))
const homepage = manifest.homepage
assert.equal(homepage, 'https://padelriot.app/')
assert.ok(read('shared/source.ts').includes("website = '" + homepage + "'"))
for (const suffix of ['', '#demo', '#numbers', '#install/cloudflare', '#install']) {
  assert.ok(read('README.md').includes('](' + homepage + suffix + ')'), 'Missing public link ' + suffix)
}
for (const doc of [
  'README.md',
  'CONTRIBUTING.md',
  'docs/cloudflare.md',
  'docs/organiser.md',
  'docs/demo.md',
]) {
  const text = read(doc)
  assert.doesNotMatch(text, /padelriot\.app\/(?:[a-z]{2}\/)?#(?:install\/practice|demo\/setup)/)
  assert.ok(
    text.includes(upstream + '/releases/latest/download/Padel-Riot-organiser.zip'),
    doc + ' needs the organiser kit.',
  )
  assert.ok(text.includes('Practise first'), doc + ' needs the offline rehearsal instructions.')
}
// Public setup and join links must lead to the same live installation in both guides.
for (const doc of ['README.md', 'docs/organiser.md']) {
  const text = read(doc)
  for (const path of ['#create', '#app', 'about']) {
    assert.ok(
      text.includes('](https://cloud.padelriot.app/' + path + ')'),
      doc + ' needs the Cloud link for ' + path,
    )
  }
  assert.doesNotMatch(
    text,
    /https:\/\/(?:beta\.padelriot\.app|itsmemeworks\.github\.io)\//i,
    doc + ' must link directly to the current public sites.',
  )
}
for (const templateName of ['bug.md', 'idea.md']) {
  assert.ok(files.has('.github/ISSUE_TEMPLATE/' + templateName))
  const link = '](' + upstream + '/issues/new?template=' + templateName + ')'
  for (const doc of ['README.md', 'CONTRIBUTING.md']) assert.ok(read(doc).includes(link))
}
assert.equal(manifest.license, 'AGPL-3.0-only')
assert.match(read('LICENSE'), /GNU AFFERO GENERAL PUBLIC LICENSE/)
assert.equal(manifest.version, lock.packages[''].version)
assert.equal(manifest.version, lock.version)
for (const name of [
  'public/notices.txt',
  'public/fonts/anton-OFL.txt',
  'public/fonts/variable-dm-sans-OFL.txt',
  'SECURITY.md',
  'CODE_OF_CONDUCT.md',
  'CHANGELOG.md',
  'docs/assets.md',
  'docs/self-hosting.md',
  'docs/archives.md',
  'docs/squad-style.md',
])
  assert.ok(files.has(name), 'Missing ' + name)
assert.ok(read('CHANGELOG.md').includes(manifest.version), 'Add release notes for the current version.')
for (const guide of [
  'README.md',
  ...[...files].filter((file) => file.startsWith('docs/') && file.endsWith('.md')),
]) {
  assert.doesNotMatch(
    read(guide),
    /Squad\s*→\s*Admin\b|Hosted sign-up and automatic migration are not available|no venue marketplace, simultaneous multi-court schedule/i,
    'Check current controls and hosting instructions in ' + guide,
  )
}
assert.match(read('docs/organiser.md'), /Manage members[\s\S]*Reconnect/)
assert.match(read('SECURITY.md'), /offline/i)
let links = 0
for (const file of files) {
  assert.ok(!lstatSync(file).isSymbolicLink(), 'Review symlink in source package')
  if (file === '.env.example') {
    assert.equal(read(file).trim(), 'RIOT_SETUP_CODE=', 'Never ship a populated setup code.')
    continue
  }
  assert.doesNotMatch(
    file,
    /(^|\/)(?:\.env(?:\.|$)|\.dev\.vars|\.openai\/|\.wrangler\/|\.sites-runtime\/|node_modules\/|host\.json|worker-secrets\.json|wrangler\.private|data\/|backups\/|secrets\/)|\.(?:bak|pem|key|pfx|db|sqlite(?:3)?(?:-.+)?|log|zip|tgz|har|m4a|wav|mp3|squad\.json)$/i,
    'Remove private or generated file from package',
  )
  if (!file.endsWith('.md')) continue
  const refs = read(file).matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)|<img\s+[^>]*src="([^"]+)"/g)
  for (const ref of refs) {
    const href = ref[1] || ref[2]
    if (/^(https?:|mailto:|#)/.test(href)) continue
    const name = relative('.', resolve(dirname(file), decodeURIComponent(href.split('#')[0])))
      .split(sep)
      .join('/')
    const shipped = files.has(name) || paths.some((item) => item.startsWith(name + '/'))
    assert.ok(shipped, file + ' references missing file ' + name)
    links++
  }
}
const packages = Object.entries(lock.packages).filter(([dir, pkg]) => dir && !pkg.dev)
for (const [dir, pkg] of packages) {
  const name = dir.split('node_modules/').at(-1)
  assert.ok(
    read('public/notices.txt').includes(name + ' ' + pkg.version + '\n'),
    'Missing production notice for ' + name,
  )
}
console.log(
  files.size +
    ' source files, ' +
    links +
    ' relative links and ' +
    packages.length +
    ' production notices verified.',
)
