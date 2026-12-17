// Exercise the built server with a fresh data directory. Never log a link,
// cookie, request body or private snapshot, even on failure.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync, statSync, copyFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
const tmp = mkdtempSync(join(tmpdir(), 'riot-host-'))
const dir = join(tmp, 'first'),
  recover = join(tmp, 'restored'),
  file = join(tmp, 'snapshot.sqlite')
let child
const tempPort = createServer()
tempPort.listen(0, '127.0.0.1')
await once(tempPort, 'listening')
const port = tempPort.address().port
await new Promise((r) => tempPort.close(r))
const url = 'http://127.0.0.1:' + port
const vars = (data) => ({
  ...process.env,
  HOST: '127.0.0.1',
  PORT: String(port),
  RIOT_ORIGIN: url,
  RIOT_DATA: data,
  RIOT_PUSH_CONTACT: '',
})
function run(data, script, ...args) {
  return execFileSync(process.execPath, ['scripts/' + script + '.mjs', ...args], {
    env: vars(data),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}
async function start(data) {
  child = spawn(process.execPath, ['build/server/node.js'], { env: vars(data), stdio: 'ignore' })
  for (let i = 0; i < 100; i++) {
    if (child.exitCode != null) throw Error('Host stopped. Build the app before running the smoke test.')
    try {
      const res = await fetch(url + '/health')
      if ((await res.text()) === 'ok') return
    } catch {}
    await delay(65)
  }
  throw Error('Local host not ready in time.')
}
async function stop() {
  if (!child || child.exitCode != null) return
  const done = once(child, 'exit')
  child.kill('SIGTERM')
  await done
  child = undefined
}
const cookie = new Map()
async function api(status, payload, query = '') {
  const r = await fetch(url + '/api/riot' + query, {
    method: payload ? 'POST' : 'GET',
    headers: {
      Origin: url,
      'X-Riot': '1',
      'Content-Type': 'application/json',
      Cookie: [...cookie.values()].join('; '),
    },
    body: payload ? JSON.stringify(payload) : undefined,
  })
  assert.equal(r.status, status)
  const session = r.headers.get('set-cookie')?.split(';')[0]
  if (session) cookie.set(session.split('=')[0], session)
  assert.match(r.headers.get('cache-control'), /no-store/)
  return r.json()
}
const create = (name, setup) => ({
  op: 'create',
  data: {
    admin: 'Alex',
    name,
    settings: { capacity: 12, history: false, chat: false, photos: false, venue: 'Centre' },
    setup,
  },
})
function setup(...args) {
  const link = run(dir, 'setup', ...args)
    .trim()
    .split('\n')
    .at(-1)
  const u = new URL(link)
  assert.equal(u.origin, url)
  assert.ok(/^#setup\/[\w-]{43}$/.test(u.hash))
  const token = u.hash.slice(7)
  assert.ok(!readFileSync(join(dir, 'host.json'), 'utf8').includes(token))
  return token
}
try {
  const first = setup()
  assert.throws(() => setup())
  if (process.platform !== 'win32') assert.equal(statSync(join(dir, 'host.json')).mode & 0o077, 0)
  await start(dir)
  const res = await fetch(url + '/')
  assert.equal(res.status, 200)
  assert.match(await res.text(), /Padel Riot/)
  assert.match(res.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/)
  assert.equal((await fetch(url + '/host.json')).status, 404)
  const initial = await api(200)
  assert.equal(initial.lobby.operator, false)
  await api(400, create('No key'))
  const one = await api(201, create('Wednesdays', first))
  const id = one.board.group.id
  await api(400, create('Used link', first))
  const second = setup('--new-link')
  assert.notEqual(second === first, true)
  await api(201, create('Fridays', second))
  assert.equal((await api(200)).lobby.groups.length, 2)
  run(dir, 'snapshot', 'backup', file)
  assert.throws(() => run(dir, 'snapshot', 'backup', file))
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o077, 0)
  await stop()
  run(recover, 'snapshot', 'restore', file)
  assert.throws(() => run(recover, 'snapshot', 'restore', file))
  copyFileSync(join(dir, 'host.json'), join(recover, 'host.json'))
  await start(recover)
  const restored = await api(200)
  assert.deepEqual(restored.lobby.groups.map((g) => g.name).sort(), ['Fridays', 'Wednesdays'])
  assert.equal((await api(200, undefined, '?group=' + id)).board.me, one.board.me)
  await api(400, create('Reused after restore', second))
  cookie.clear()
  await api(403, undefined, '?group=' + id)
  console.log(
    'Host verified · private setup, two groups, link rotation, persistence, SQLite backup and restore.',
  )
} finally {
  await stop()
  rmSync(tmp, { recursive: true, force: true })
}
