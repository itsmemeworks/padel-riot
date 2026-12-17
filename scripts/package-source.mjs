// Build a local source ZIP from a verified commit. No tag, publication,
// upload, change of visibility or use of a working-tree deployment folder.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, basename } from 'node:path'
const out = process.argv[2]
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
const zip = execFileSync(
  'git',
  ['archive', '--format=zip', '--prefix=padel-riot-' + version + '/', sha],
  { maxBuffer: 64 * 1024 * 1024 },
)
const hash = createHash('sha256').update(zip).digest('hex')
writeFileSync(file, zip, { flag: 'wx', mode: 0o600 })
writeFileSync(file + '.sha256', hash + '  ' + basename(file) + '\n', { flag: 'wx', mode: 0o600 })
console.log('Private local archive and checksum saved for ' + sha + ' after ' + run.url)
