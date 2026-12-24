// Run the launcher's pinned CLI against a disposable loopback provider. This exercises
// the real configuration parser, D1 migration client, Worker bundler and upload format.
// There is no login, real account, public URL or dependency on a provider token.
import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Worker, isMainThread, workerData } from 'node:worker_threads'
import { isolatedEnv, provision, wranglerCommands } from './cloudflare.mjs'

const account = { id: '1'.repeat(32), name: 'Local test' }
if (!isMainThread) {
  const { folder, port, state } = workerData
  const env = {
    ...isolatedEnv(folder),
    CLOUDFLARE_API_TOKEN: '0'.repeat(40),
    CLOUDFLARE_API_BASE_URL: 'http://127.0.0.1:' + port,
  }
  const wrangler = wranglerCommands(folder, env)
  const profile = JSON.parse(wrangler(['whoami', '--json'], 'Checking the local account'))
  assert.equal(profile.accounts[0]?.id, account.id)
  env.CLOUDFLARE_ACCOUNT_ID = account.id
  await provision({ folder, state, write: () => {}, wrangler })
  assert.equal(state.url, 'https://' + state.name + '.local-only.workers.dev')
} else {
  const folder = mkdtempSync(join(tmpdir(), 'riot provider '))
  const state = {
    name: 'padel-riot-' + randomBytes(6).toString('hex'),
    code: randomBytes(32).toString('base64url'),
  }
  const digest = createHash('sha256').update(state.code).digest('base64')
  const db = new DatabaseSync(':memory:')
  const record = {
    name: state.name + '-db',
    uuid: randomUUID(),
    version: 'production',
    created_at: new Date().toISOString(),
  }
  let created = false,
    deployed = false,
    scheduled = false,
    gotAssets = false
  const server = createServer(async (req, res) => {
    const route = new URL(req.url, 'http://localhost').pathname.replace('/accounts/' + account.id, '')
    const method = req.method
    const chunks = []
    for await (const part of req) chunks.push(part)
    const body = Buffer.concat(chunks).toString()
    assert.ok(!body.includes(state.code), 'Never send the first setup link to the provider.')
    function reply(result, code = 0) {
      res.writeHead(code ? 404 : 200, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({
          success: !code,
          result,
          errors: code ? [{ code, message: 'No such app' }] : [],
          messages: [],
        }),
      )
    }
    if (route === '/user/tokens/verify') return reply({ status: 'active' })
    if (route === '/user') return reply({ email: 'installer@example.org' })
    if (route === '/accounts') return reply([account])
    if (route === '/memberships') return reply([{ account, status: 'accepted' }])
    if (route === '/d1/database') {
      if (method === 'GET') return reply(created ? [record] : [])
      assert.equal(method, 'POST')
      assert.equal(created, false)
      assert.equal(JSON.parse(body).name, record.name)
      created = true
      return reply(record)
    }
    if (route === '/d1/database/' + record.uuid + '/query') {
      assert.ok(created)
      const { sql, params = [] } = JSON.parse(body)
      const read = /^\s*(SELECT|PRAGMA)/i.test(sql)
      const results = read ? db.prepare(sql).all(...params) : []
      if (!read) db.exec(sql)
      return reply([
        {
          success: true,
          results,
          meta: {
            duration: 2,
            rows_read: 1,
            rows_written: 1,
            changed_db: !read,
            last_row_id: 1,
            size_after: 4096,
          },
        },
      ])
    }
    const script = '/workers/scripts/' + state.name
    if (route === '/workers/services/' + state.name) return reply(null, 10090)
    if (route === '/workers/subdomain') return reply({ subdomain: 'local-only' })
    if (route === script + '/subdomain') return reply({ enabled: true, previews_enabled: false })
    if (route === script + '/settings') return reply({ bindings: [] })
    if (route === script + '/deployments') return reply({ deployments: [] })
    if (route === script + '/assets-upload-session') {
      assert.ok(body.includes('/index.html'))
      gotAssets = true
      return reply({ buckets: [], jwt: 'local-only' })
    }
    if (route === script && method === 'PUT') {
      assert.ok(gotAssets)
      const tables = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE name LIKE 'riot_%' AND type='table' ORDER BY name",
        )
        .all()
        .map((row) => row.name)
      assert.deepEqual(tables, [
        'riot_availability',
        'riot_chats',
        'riot_draws',
        'riot_groups',
        'riot_limits',
        'riot_matches',
        'riot_photos',
        'riot_styles',
        'riot_wakes',
      ])
      assert.ok(
        body.includes(record.uuid) && body.includes('RIOT_INSTALL_HASH') && body.includes(digest),
        'Check the D1 binding and setup digest.',
      )
      deployed = true
      return reply({
        id: state.name,
        tag: 'local',
        etag: 'local',
        modified_on: new Date().toISOString(),
        usage_model: 'standard',
        startup_time_ms: 1,
        placement: { mode: 'off' },
      })
    }
    if (route === '/workers/scripts/' + state.name + '/schedules') {
      assert.equal(method, 'PUT')
      assert.ok(deployed)
      assert.deepEqual(JSON.parse(body), [{ cron: '*/5 * * * *' }])
      scheduled = true
      return reply({ schedules: JSON.parse(body) })
    }
    if (route === '/workers/workers/' + state.name)
      return reply({
        name: state.name,
        id: state.name,
        subdomain: { enabled: true, previews_enabled: false },
        observability: { enabled: false },
      })
    throw Error('Review the new Wrangler request: ' + method + ' ' + route)
  })
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const client = new Worker(new URL(import.meta.url), {
      workerData: { folder, port: server.address().port, state },
    })
    const [result] = await once(client, 'exit')
    assert.equal(result, 0)
    assert.ok(scheduled)
    assert.ok(deployed)
    console.log(
      'Local Cloudflare simulation verified · account selection, fresh D1, migrations, assets, setup digest and deployment target.',
    )
  } finally {
    server.close()
    db.close()
    rmSync(folder, { recursive: true, force: true })
  }
}
