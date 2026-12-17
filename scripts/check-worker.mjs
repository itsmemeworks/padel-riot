// Disposable local Workers/D1 integration test. No Cloudflare login needed.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { randomBytes, createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
const tmp = mkdtempSync(join(tmpdir(), 'riot-worker-'))
const state = join(tmp, 'd1')
const secret = randomBytes(32).toString('base64url')
const hash = createHash('sha256').update(secret).digest('base64')
const envFile = join(tmp, '.env')
writeFileSync(envFile, 'RIOT_SETUP_HASH="' + hash + '"\n', { mode: 0o600 })
const tempPort = createServer()
tempPort.listen(0, '127.0.0.1')
await once(tempPort, 'listening')
const port = tempPort.address().port
await new Promise((r) => tempPort.close(r))
const url = 'http://127.0.0.1:' + port
const env = {
  ...process.env,
  WRANGLER_SEND_METRICS: 'false',
  CLOUDFLARE_API_TOKEN: '',
  CLOUDFLARE_API_KEY: '',
}
const cli = resolve('node_modules/wrangler/bin/wrangler.js')
let worker
const api = async (payload, expected, session = '', query = '') => {
  const res = await fetch(url + '/api/riot' + query, {
    method: payload ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Origin: url, 'X-Riot': '1', Cookie: session },
    body: payload ? JSON.stringify(payload) : undefined,
  })
  assert.equal(res.status, expected)
  return { json: await res.json(), session: res.headers.get('Set-Cookie')?.split(';')[0] }
}
try {
  execFileSync(
    process.execPath,
    [cli, 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', state],
    { stdio: 'pipe', env },
  )
  worker = spawn(
    process.execPath,
    [
      cli,
      'dev',
      '--local',
      '--ip',
      '127.0.0.1',
      '--port',
      String(port),
      '--inspector-port',
      '0',
      '--env-file',
      envFile,
      '--persist-to',
      state,
    ],
    { stdio: ['ignore', 'pipe', 'pipe'], env },
  )
  worker.stdout.resume()
  worker.stderr.resume()
  let ready = false
  for (let i = 0; i < 175; i++) {
    if (worker.exitCode != null) break
    try {
      const homepage = await fetch(url)
      if (homepage.ok && (await homepage.text()).includes('Padel Riot')) {
        ready = true
        break
      }
    } catch {}
    await delay(110)
  }
  assert.ok(ready, 'Unable to start the local Worker. Build the frontend first.')
  const initial = await api(undefined, 200)
  assert.deepEqual(initial.json.lobby, { operator: false, groups: [] })
  const payload = {
    op: 'create',
    data: {
      name: 'The test club',
      admin: 'Avery',
      settings: { capacity: 16, chat: true, history: false, photos: false, venue: 'Test court' },
    },
  }
  await api(payload, 400)
  payload.data.setup = secret
  const owner = await api(payload, 201)
  await api(payload, 400)
  const group = owner.json.board.group.id
  const issue = await api({ op: 'issue', group, kind: 'invite' }, 200, owner.session)
  const entrant = await api({ op: 'join', group, name: 'Lou', token: issue.json.token.value }, 200)
  const query = '?group=' + group
  const pending = (await api(undefined, 200, owner.session, query)).json.board.pending[0]
  assert.equal(entrant.json.waiting.code, pending.code)
  await api({ op: 'decide', group, id: pending.id, accept: true }, 200, owner.session)
  const live = (await api(undefined, 200, entrant.session, query)).json.board
  assert.equal(live.group.players.length, 2)
  assert.equal(live.pending.length, 0)
  await api(undefined, 403, '', query)
  console.log(
    'Local Worker verified · private setup, D1 migrations, invite approval, restricted sessions and assets.',
  )
} finally {
  if (worker && worker.exitCode == null) {
    const done = once(worker, 'exit')
    worker.kill('SIGTERM')
    await done
  }
  rmSync(tmp, { recursive: true, force: true })
}
