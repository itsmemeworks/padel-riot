// Disposable D1 and static assets for a single Playwright scenario. The test
// gets the setup code through its IPC channel. No existing install is used.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:net'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'

const edition = process.argv[2]
assert.ok(process.send && ['cloud', 'self-hosted'].includes(edition))
const cloud = edition === 'cloud'
const dir = mkdtempSync(join(tmpdir(), 'riot-night-'))
const cli = resolve('node_modules/wrangler/bin/wrangler.js')
const config = join(dir, 'wrangler.json')
const vars = join(dir, 'vars.env')
const setup = cloud ? undefined : randomBytes(32).toString('base64url')
const env = {
  PATH: process.env.PATH,
  HOME: dir,
  TMPDIR: tmpdir(),
  WRANGLER_SEND_METRICS: 'false',
  WRANGLER_HIDE_BANNER: 'true',
}
const common = ['--local', '--config', config, '--persist-to', join(dir, 'db')]
let worker
let stopping = false
async function close() {
  if (stopping) return
  stopping = true
  if (worker?.exitCode === null && !worker.signalCode) {
    const closed = once(worker, 'exit')
    worker.kill()
    await closed
  }
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
  if (process.connected) process.disconnect()
}
process.once('disconnect', close)
process.once('SIGTERM', close)
try {
  writeFileSync(
    vars,
    cloud ? '' : 'RIOT_SETUP_CODE=' + setup + '\nRIOT_USAGE=off\nRIOT_INSTALL=single\n',
    { mode: 0o600 },
  )
  writeFileSync(
    config,
    JSON.stringify({
      name: 'riot-night',
      main: resolve(cloud ? 'dist/server/index.js' : 'server/worker.ts'),
      no_bundle: cloud,
      compatibility_date: '2026-05-15',
      compatibility_flags: ['nodejs_compat'],
      assets: {
        directory: resolve(cloud ? 'dist/client' : 'dist'),
        binding: 'ASSETS',
        run_worker_first: cloud
          ? ['/', '/api/*', '/.well-known/*', '/open', '/help', '/delete-account']
          : ['/', '/api/*'],
      },
      d1_databases: [
        {
          binding: 'DB',
          database_id: '00000000-0000-0000-0000-000000000000',
          database_name: 'local-night',
          migrations_dir: resolve(cloud ? 'drizzle' : 'migrations'),
        },
      ],
    }),
  )
  execFileSync(process.execPath, [cli, 'd1', 'migrations', 'apply', 'DB', ...common], {
    cwd: dir,
    env,
    stdio: 'ignore',
    timeout: 25000,
  })
  const listener = createServer().listen(0, '127.0.0.1')
  await once(listener, 'listening')
  const { port } = listener.address()
  await new Promise((done) => listener.close(done))
  const origin = 'http://127.0.0.1:' + port
  worker = spawn(
    process.execPath,
    [
      cli,
      'dev',
      ...common,
      '--env-file',
      vars,
      '--ip',
      '127.0.0.1',
      '--port',
      String(port),
      '--inspector-port',
      '0',
      '--show-interactive-dev-session=false',
    ],
    { cwd: dir, env, stdio: ['ignore', 'ignore', 'inherit'] },
  )
  let ready = false
  for (let n = 0; n < 120 && !stopping && worker.exitCode === null; n++) {
    const cfg = await fetch(origin + '/api/config', {
      redirect: 'error',
      signal: AbortSignal.timeout(1000),
    })
      .then((r) => r.json())
      .catch(() => undefined)
    if (cfg) {
      assert.equal(cfg.edition, edition)
      assert.equal(cfg.registration, cloud ? 'open' : 'setup')
      assert.equal(cfg.purchaseEnabled, false)
      process.send({ origin, setup })
      ready = true
      break
    }
    await delay(100)
  }
  if (!ready && !stopping) throw Error('No local Worker')
} catch (e) {
  if (process.connected) process.send({ origin: '' })
  console.error('Could not start the disposable ' + edition + ' Worker.', e.message)
  await close()
  process.exitCode = 1
}
