import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { createHash, randomBytes } from 'node:crypto'
import { welcome } from './organiser.mjs'
import { configFor, deploymentURL, isolatedEnv, provision } from './cloudflare.mjs'
const name = 'padel-riot-0123456789ab',
  db = '01234567-1111-4222-8333-556677889900'
const domain = 'https://' + name + '.example.workers.dev'
test('the organiser kit starts offline and keeps the installer, rehearsal and source separate', () => {
  const html = welcome('0.1.0-beta.2')
  assert.ok(html.includes('0.1.0-beta.2'))
  assert.doesNotMatch(html, /<script|(?:src|href)="https?:/i)
  const links = Array.from(html.matchAll(/href="Kit\/([^"]+)"/g), (m) => m[1])
  assert.deepEqual(links, ['Cloudflare.html', 'Practice.html#demo/setup', 'Source.zip', 'Licences.txt'])
  assert.throws(() => welcome('<invalid>'))
})
function harness(t) {
  const folder = mkdtempSync(join(tmpdir(), 'squad-test-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const state = { name, code: randomBytes(32).toString('base64url') }
  const commands = [],
    databases = [],
    saves = []
  const input = {
    folder,
    state,
    write: () => saves.push(structuredClone(state)),
    wrangler(args) {
      commands.push(args)
      if (args[1] === 'list') return JSON.stringify(databases)
      if (args[1] === 'create') databases.push({ name: args[2], uuid: db })
      if (args[0] === 'deploy') return 'Deployed to ' + domain + '\n'
      return ''
    },
  }
  return { input, commands, databases, saves }
}

test('one command provisions the intended database, applies migrations before publish and only uploads a digest', async (t) => {
  const { input, commands, saves } = harness(t)
  const { folder, state } = input
  await provision(input)
  assert.equal(state.url, domain)
  assert.equal(state.db, db)
  assert.equal(saves[0].pendingDb, true)
  assert.equal(saves[1].db, db)
  assert.equal(saves[2].url, domain)
  const config = JSON.parse(readFileSync(join(folder, 'wrangler.json'), 'utf8'))
  assert.equal(config.name, name)
  assert.equal(config.workers_dev, true)
  assert.equal(config.preview_urls, false)
  assert.equal(config.vars.RIOT_INSTALL, 'single')
  assert.equal(config.d1_databases[0].database_id, db)
  assert.equal(resolve(folder, config.d1_databases[0].migrations_dir), resolve('migrations'))
  assert.equal(resolve(folder, config.main), resolve('server/worker.ts'))
  assert.equal(resolve(folder, config.assets.directory), resolve('dist'))
  assert.equal(commands.filter(([_, op]) => op === 'create').length, 1)
  assert.deepEqual(commands.at(-2).slice(0, 5), ['d1', 'migrations', 'apply', 'DB', '--remote'])
  assert.equal(commands.at(-1)[0], 'deploy')
  assert.ok(commands.at(-1).includes('--strict'))
  assert.ok(!JSON.stringify({ commands, config }).includes(state.code))
  const secrets = JSON.parse(readFileSync(join(folder, 'install.json'), 'utf8'))
  assert.deepEqual(secrets, {
    RIOT_INSTALL_HASH: createHash('sha256').update(state.code).digest('base64'),
  })
})
test('resume after an interrupted migration reuses the database and does not publish early', async (t) => {
  const { input, commands } = harness(t)
  const failOnce = (args) => {
    if (args[1] === 'migrations') throw Error('offline')
    return input.wrangler(args)
  }
  await assert.rejects(provision({ ...input, wrangler: failOnce }), /offline/)
  assert.equal(input.state.db, db)
  assert.equal(commands.filter((a) => a[0] === 'deploy').length, 0)
  await provision(input)
  assert.equal(commands.filter((a) => a[1] === 'create').length, 1)
  assert.equal(input.state.url, domain)
})
test('a lost database creation response is safe to retry', async (t) => {
  const { input, commands } = harness(t)
  await assert.rejects(
    provision({
      ...input,
      wrangler(args) {
        const result = input.wrangler(args)
        if (args[1] === 'create') throw Error('network')
        return result
      },
    }),
    /network/,
  )
  await provision(input)
  assert.equal(input.state.db, db)
  assert.equal(commands.filter((a) => a[1] === 'create').length, 1)
})
test('a name collision or wrong database blocks migrations and deployment', async (t) => {
  const { input, commands, databases } = harness(t)
  databases.push({ name: name + '-db', uuid: db })
  await assert.rejects(provision(input), /taken/)
  input.state.db = '99999999-1111-4222-8333-556677889900'
  await assert.rejects(provision(input), /missing/)
  assert.ok(commands.every((a) => a[1] === 'list'))
})
test('private launch only opens the expected HTTPS hostname and ignores inherited credentials', () => {
  assert.equal(deploymentURL([domain + '/'], name), domain)
  for (const url of [
    'http://' + name + '.test.workers.dev',
    domain + '.example.com',
    domain + '?q=1',
    domain + '#other',
    'https://other.test.workers.dev',
    'https://user@' + name + '.test.workers.dev',
  ]) {
    assert.throws(() => deploymentURL([url], name))
  }
  const env = isolatedEnv('/temporary', {
    PATH: '/bin',
    CLOUDFLARE_API_TOKEN: 'test',
    WRANGLER_HOME: '/other',
    CLOUDFLARE_ACCOUNT_ID: 'other',
    CLOUDFLARE_API_BASE_URL: 'elsewhere',
  })
  assert.equal(env.HOME, '/temporary')
  assert.equal(env.XDG_CONFIG_HOME, env.HOME)
  assert.equal(env.CLOUDFLARE_AUTH_USE_KEYRING, 'false')
  assert.equal(env.CLOUDFLARE_API_TOKEN, undefined)
  assert.equal(env.CLOUDFLARE_API_BASE_URL, undefined)
  assert.equal(env.CLOUDFLARE_ACCOUNT_ID, undefined)
  assert.throws(() => configFor('.', { name, db: '00000000-0000-4000-8000-000000000000' }))
})
