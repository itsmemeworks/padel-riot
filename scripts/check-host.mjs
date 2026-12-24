// Exercise the built server with a fresh data directory. Never log a link,
// cookie, request body or private snapshot, even on failure.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync, statSync, copyFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
// Optional trusted previous checkout. Create and save data with its actual
// executable, then open that snapshot on this revision and test a rollback.
const previous =
  process.argv[2] === '--previous' && process.argv[3] ? resolve(process.argv[3]) : undefined
let release = previous ?? process.cwd()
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
    cwd: release,
    env: vars(data),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}
async function start(data) {
  child = spawn(process.execPath, ['build/server/node.js'], {
    cwd: release,
    env: vars(data),
    stdio: 'ignore',
  })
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
async function api(status, payload, query = '', accept = 'gzip', compression = false) {
  const r = await fetch(url + '/api/riot' + query, {
    method: payload ? 'POST' : 'GET',
    headers: {
      Origin: url,
      'Accept-Encoding': accept,
      'X-Riot': '1',
      'Content-Type': 'application/json',
      Cookie: [...cookie.values()].join('; '),
    },
    body: payload ? JSON.stringify(payload) : undefined,
  })
  assert.equal(r.status, status)
  assert.equal(r.headers.get('content-encoding'), compression ? 'gzip' : null)
  if (compression) assert.match(r.headers.get('vary'), /Accept-Encoding/)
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
  const historyQuery = '?sync=2&group=' + id
  const venues = []
  let revision = one.board.revision
  for (let i = 0; i < 14; i++) {
    const venue = 'Example Padel ' + (i + 1)
    venues.push(venue)
    const action = {
      type: 'book',
      booking: {
        day: '2090-10-' + String(1 + i).padStart(2, '0'),
        time: '15:00',
        minutes: 90,
        venue,
        court: 'Court A',
        link: '',
      },
    }
    const saved = await api(200, { op: 'action', group: id, revision, action }, '?sync=2')
    assert.ok(saved.game)
    revision++
  }
  if (!previous) {
    const from = '2090-11-02'
    await api(
      200,
      {
        op: 'action',
        group: id,
        revision,
        action: { type: 'findGame', from, to: from, choices: [from + '-am'] },
      },
      '?sync=2',
    )
    revision++
  }
  const kit = {
    format: 'padel-riot-squad',
    version: 1,
    name: 'Wednesdays',
    style: {
      palette: 'clay',
      badge: '',
      greetings: ['How’s the lob, {name}?'],
      lines: [],
      calls: ['Mine!'],
      soundName: 'Match point',
      clips: [{ label: 'Bounce', events: ['teams'] }],
      starters: [],
    },
    audio: [Buffer.alloc(16000, 5).toString('base64')],
  }
  await api(
    200,
    { op: 'action', group: id, revision, action: { type: 'style', kit, original: kit.name, stamp: 0 } },
    '?kit=' + id,
  )
  revision++
  const active = await api(200, undefined, historyQuery, 'br, gzip', true)
  assert.deepEqual(active.board.group.style, kit.style)
  assert.ok(active.board.space.styleBytes > kit.audio[0].length)
  assert.equal(active.board.revision, revision)
  assert.equal(active.board.space.matches, venues.length)
  const expanded = await api(200, undefined, historyQuery, 'gzip;q=0, identity')
  assert.deepEqual(expanded.board.group.games, active.board.group.games)
  run(dir, 'snapshot', 'backup', file)
  assert.throws(() => run(dir, 'snapshot', 'backup', file))
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o077, 0)
  await stop()
  release = process.cwd()
  const missing = join(tmp, 'missing.sqlite')
  copyFileSync(file, missing)
  const broken = new DatabaseSync(missing)
  broken.exec('DELETE FROM riot_matches WHERE rowid=(SELECT min(rowid) FROM riot_matches)')
  broken.close()
  assert.throws(() => run(recover, 'snapshot', 'restore', missing))
  if (!previous) {
    const lostPolls = join(tmp, 'lost-polls.sqlite')
    copyFileSync(file, lostPolls)
    const partial = new DatabaseSync(lostPolls)
    assert.equal(partial.prepare('DELETE FROM riot_availability').run().changes, 1)
    partial.close()
    assert.throws(() => run(recover, 'snapshot', 'restore', lostPolls))
  }
  const lostStyle = join(tmp, 'lost-style.sqlite')
  copyFileSync(file, lostStyle)
  const corrupt = new DatabaseSync(lostStyle)
  corrupt.exec("UPDATE riot_styles SET audio='[]'")
  corrupt.close()
  assert.throws(() => run(recover, 'snapshot', 'restore', lostStyle))
  run(recover, 'snapshot', 'restore', file)
  assert.throws(() => run(recover, 'snapshot', 'restore', file))
  copyFileSync(join(dir, 'host.json'), join(recover, 'host.json'))
  await start(recover)
  await checkStatic()
  const cfg = await (await fetch(url + '/api/config')).json()
  assert.equal(cfg.version, JSON.parse(readFileSync('package.json', 'utf8')).version)
  assert.equal(cfg.api, 1)
  const restored = await api(200)
  assert.deepEqual(restored.lobby.groups.map((g) => g.name).sort(), ['Fridays', 'Wednesdays'])
  assert.equal((await api(200, undefined, '?group=' + id)).board.me, one.board.me)
  const archive = await api(200, undefined, historyQuery, 'gzip', true)
  assert.deepEqual(archive.board.group.games, active.board.group.games)
  assert.deepEqual(archive.board.space, active.board.space)
  assert.deepEqual(archive.board.group.style, kit.style)
  if (!previous) assert.deepEqual(archive.board.group.windows, active.board.group.windows)
  const media = await api(
    200,
    undefined,
    '?group=' + id + '&audio=' + archive.board.group.styleAt,
    'identity',
  )
  assert.equal(media.audio.length, 1)
  assert.equal(media.audio[0] === kit.audio[0], true)
  await api(400, create('Reused after restore', second))
  if (previous) {
    await stop()
    release = previous
    const rollback = join(tmp, 'rollback')
    run(rollback, 'snapshot', 'restore', file)
    copyFileSync(join(dir, 'host.json'), join(rollback, 'host.json'))
    await start(rollback)
    const prior = await api(200, undefined, historyQuery, 'gzip', true)
    assert.deepEqual(prior.board.group.games, active.board.group.games)
    assert.deepEqual(prior.board.group.style, kit.style)
    assert.equal(prior.board.me, one.board.me)
    assert.deepEqual((await api(200)).lobby.groups.map((g) => g.name).sort(), ['Fridays', 'Wednesdays'])
    console.log('Previous release → upgrade → rollback verified on isolated host copies.')
  }
  cookie.clear()
  await api(403, undefined, '?group=' + id)
  console.log(
    'Host verified · private setup, two groups, link rotation, compressed history, squad style, audio, SQLite backup and restore.',
  )
} finally {
  await stop()
  rmSync(tmp, { recursive: true, force: true })
}

// Exercise the production server, including the browser's second visit.
// Validators must describe the actual representation, even on HEAD.
async function checkStatic() {
  const get = (path, encoding, extra = {}, method = 'GET') =>
    fetch(url + path, { method, headers: { 'Accept-Encoding': encoding, ...extra } })
  const first = await get('/', 'gzip')
  assert.equal(first.status, 200)
  assert.equal(first.headers.get('cache-control'), 'no-cache')
  assert.equal(first.headers.get('content-encoding'), 'gzip')
  const html = await first.text()
  const translated = await get('/?lang=es', 'gzip', { 'If-None-Match': first.headers.get('etag') })
  assert.equal(translated.status, 200)
  assert.notEqual(translated.headers.get('etag'), first.headers.get('etag'))
  assert.match(await translated.text(), /Te invitan a un grupo de pádel/)
  const entry = html.match(/<script[^>]+src="(\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(entry)
  for (const path of ['/', entry, '/alerts.js', '/riot.webmanifest', '/badge-96.png']) {
    const initial = await get(path, 'br, gzip')
    assert.equal(initial.status, 200)
    if (path === entry) {
      assert.equal(initial.headers.get('cache-control'), 'public, max-age=31536000, immutable')
      assert.match(initial.headers.get('vary') ?? '', /accept-encoding/i)
      assert.equal(initial.headers.get('content-encoding'), 'br')
    }
    const validator = initial.headers.get('etag')
    assert.ok(validator)
    const bytes = await initial.arrayBuffer()
    assert.ok(bytes.byteLength)
    const probe = await get(path, 'br, gzip', {}, 'HEAD')
    assert.equal(probe.headers.get('etag'), validator)
    assert.equal(probe.headers.get('content-length'), initial.headers.get('content-length'))
    assert.equal(probe.headers.get('content-encoding'), initial.headers.get('content-encoding'))
    assert.equal((await probe.arrayBuffer()).byteLength, 0)
    const second = await get(path, 'br, gzip', { 'If-None-Match': '"old", ' + validator })
    assert.equal(second.status, 304)
    assert.equal(second.headers.get('etag'), validator)
    assert.equal((await second.arrayBuffer()).byteLength, 0)
  }
  const plain = await get(entry, 'gzip;q=0, br;q=0, identity')
  assert.equal(plain.headers.get('content-encoding'), null)
  const zipped = await get(entry, 'gzip;q=0.8, br;q=0.2')
  assert.equal(zipped.headers.get('content-encoding'), 'gzip')
  assert.equal(await plain.text(), await zipped.text())
  assert.match(
    readFileSync('dist/_headers', 'utf8'),
    /\/assets\/\*\s+Cache-Control: public, max-age=31536000, immutable/i,
  )
}
