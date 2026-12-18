// Build a private source ZIP or organiser kit from a verified commit. No upload,
// tag or change of visibility. The kit includes the identical source archive.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, basename } from 'node:path'
const organiser = process.argv[2] === '--organiser'
const out = process.argv[organiser ? 3 : 2]
assert.ok(out?.endsWith('.zip'), 'Choose a new private path ending in .zip.')
const file = resolve(out)
assert.ok(!existsSync(file) && !existsSync(file + '.sha256'), 'Choose a new filename.')
const read = (command, ...args) => execFileSync(command, args, { encoding: 'utf8' }).trim()
assert.equal(read('git', 'status', '--porcelain'), '', 'Commit the intended changes first.')
const sha = read('git', 'rev-parse', 'HEAD')
const repo = JSON.parse(read('gh', 'repo', 'view', '--json', 'nameWithOwner,defaultBranchRef'))
const runs = JSON.parse(
  read(
    'gh',
    'run',
    'list',
    '--repo',
    repo.nameWithOwner,
    '--workflow',
    'verify.yml',
    '--branch',
    repo.defaultBranchRef.name,
    '--commit',
    sha,
    '--json',
    'headSha,event,conclusion,status,url',
    '--limit',
    '10',
  ),
)
const run = runs.find((r) => r.headSha === sha && ['push', 'workflow_dispatch'].includes(r.event))
assert.ok(
  run && run.status === 'completed' && run.conclusion === 'success',
  'Wait for a green Verify Padel Riot run on this commit.',
)
execFileSync(process.execPath, ['scripts/check-release.mjs'], { stdio: 'inherit' })
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
assert.match(version, /^[0-9][a-zA-Z0-9.-]*$/)
const source = execFileSync(
  'git',
  ['archive', '--format=zip', '--prefix=padel-riot-' + version + '/', sha],
  { maxBuffer: 64 * 1024 * 1024 },
)
let zip = source
if (organiser) {
  // Rebuild both HTML files from this verified checkout. Avoid inheriting links
  // intended only for the publisher's own website.
  const npm = process.env.npm_execpath
  assert.ok(npm, 'Run npm run package:organiser with the path of your output ZIP.')
  const env = { ...process.env, VITE_RIOT_DEPLOY_REPO: '', VITE_RIOT_SOURCE_URL: '' }
  for (const script of ['build:demo', 'build:kit']) {
    execFileSync(process.execPath, [npm, 'run', script], { env, stdio: 'inherit' })
  }
  assert.equal(read('git', 'rev-parse', 'HEAD'), sha)
  assert.equal(read('git', 'status', '--porcelain'), '', 'The sources changed while packaging.')
  const { organiserArchive } = await import('./organiser.mjs')
  zip = organiserArchive(source, version)
}
const hash = createHash('sha256').update(zip).digest('hex')
writeFileSync(file, zip, { flag: 'wx', mode: 0o600 })
writeFileSync(file + '.sha256', hash + '  ' + basename(file) + '\n', { flag: 'wx', mode: 0o600 })
console.log('Private local archive and checksum saved for ' + sha + ' after ' + run.url)
