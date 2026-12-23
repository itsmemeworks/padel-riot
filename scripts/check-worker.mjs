// Disposable local Workers/D1 integration test. No Cloudflare login needed.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync, writeFileSync, readFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
const tmp = mkdtempSync(join(tmpdir(), 'riot-worker-'))
const state = join(tmp, '.wrangler', 'state')
const envFile = join(tmp, '.env')
const workerSetup = join(tmp, 'worker-secrets.json')
let secret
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
  const provision = (...args) => {
    const result = execFileSync(process.execPath, ['scripts/setup.mjs', '--worker', ...args], {
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...env, RIOT_DATA: tmp, RIOT_ORIGIN: 'https://beta.example.org', RIOT_PUSH_CONTACT: '' },
    })
    const link = new URL(result.trim().split('\n').at(-1))
    assert.equal(link.origin, 'https://beta.example.org')
    const key = link.hash.slice(7)
    const raw = readFileSync(workerSetup, 'utf8')
    const config = JSON.parse(raw)
    assert.ok(!raw.includes(key))
    assert.ok(createHash('sha256').update(key).digest('base64') === config.RIOT_SETUP_HASH)
    if (process.platform !== 'win32') assert.equal(statSync(workerSetup).mode & 0o077, 0)
    return { key, config }
  }
  const first = provision()
  assert.throws(() => provision())
  const second = provision('--new-link')
  assert.ok(first.key !== second.key)
  assert.ok(first.config.RIOT_VAPID === second.config.RIOT_VAPID)
  const push = JSON.parse(second.config.RIOT_VAPID)
  assert.ok(push.privateKey && push.publicKey && push.subject === 'https://beta.example.org')
  secret = second.key
  // Use only the hash for the emulator. No real push subscriptions or calls.
  const stopWorker = async () => {
    if (worker && worker.exitCode == null) {
      const stop = once(worker, 'exit')
      worker.kill('SIGTERM')
      await stop
    }
  }
  const start = async (state, vars) => {
    await stopWorker()
    writeFileSync(
      envFile,
      Object.entries(vars)
        .map(([k, v]) => k + '=' + JSON.stringify(v))
        .join('\n') + '\n',
      { mode: 0o600 },
    )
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
  }
  await start(state, { RIOT_SETUP_HASH: second.config.RIOT_SETUP_HASH })
  const initial = await api(undefined, 200)
  assert.deepEqual(initial.json.lobby, { operator: false, groups: [], canReport: true })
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
  const match = {
    type: 'book',
    booking: {
      day: '2090-08-12',
      timeZone: 'Europe/Madrid',
      time: '19:00',
      minutes: 90,
      venue: 'Test Padel',
      court: 'Three',
      link: 'https://app.playtomic.com/t/test-case',
    },
  }
  const submit = (action, revision, session = owner.session, status = 200) =>
    api({ op: 'action', group, action, revision }, status, session, '?sync=2')
  const booked = await submit(match, live.revision)
  const game = booked.json.game
  assert.ok(game)
  await submit(
    { ...match, booking: { ...match.booking, day: '2090-08-15' } },
    live.revision + 1,
    owner.session,
    400,
  )
  await submit({ type: 'post', game, text: 'See you on court' }, live.revision + 1, entrant.session)
  const updates = query + '&sync=2&after=' + live.revision
  const feed = (await api(undefined, 200, owner.session, updates)).json
  assert.equal(feed.board.space.matches, 1)
  assert.equal(feed.board.group.games[0].messageCount, 1)
  assert.equal(feed.board.group.games[0].messages, undefined)
  assert.ok(feed.board.space.chatBytes > 0)
  const detail = (await api(undefined, 200, entrant.session, updates + '&focus=' + game)).json
  assert.equal(detail.board.space, undefined)
  assert.equal(detail.board.group.games[0].messages[0].text, 'See you on court')
  await api(undefined, 403, '', query)
  assert.equal(feed.board.group.games[0].starts, Date.parse('2090-08-12T17:00:00Z'))
  // A maximum-duration clip bank exercises an actual D1 row and the
  // authenticated upload path. Normal incremental reads omit all audio.
  const stamp = feed.board.revision
  const kit = {
    format: 'padel-riot-squad',
    version: 1,
    name: 'The away team',
    style: {
      palette: 'mint',
      badge: '',
      greetings: ['Hi, {name}'],
      lines: [],
      calls: ['Mine!'],
      starters: [],
      soundName: 'Our calls',
      clips: Array(8).fill({ label: 'Lob', events: ['teams'] }),
    },
    audio: Array(8).fill(Buffer.alloc(96000, 4).toString('base64')),
  }
  const save = {
    op: 'action',
    group,
    revision: stamp,
    action: { type: 'style', kit, original: payload.data.name, stamp: 0 },
  }
  await api(save, 403, entrant.session, '?sync=2&kit=' + group)
  await api(save, 200, owner.session, '?sync=2&kit=' + group)
  const styled = (await api(undefined, 200, entrant.session, query + '&sync=2&after=' + stamp)).json
    .board.group
  assert.equal(styled.style.palette, 'mint')
  assert.equal(styled.audio, undefined)
  const audioQuery = query + '&audio=' + styled.styleAt
  await api(undefined, 403, '', audioQuery)
  const clips = (await api(undefined, 200, entrant.session, audioQuery)).json.audio
  assert.equal(clips.length, 8)
  assert.equal(clips[0] === kit.audio[0], true)
  // Restore into empty, isolated storage. Never use a live account for this rehearsal.
  await stopWorker()
  const dump = join(tmp, 'squad.sql')
  const restored = join(tmp, 'rehearsal')
  // Local export uses the config directory's .wrangler/state, even for tests.
  const localConfig = join(tmp, 'wrangler.jsonc')
  writeFileSync(localConfig, readFileSync('wrangler.jsonc'))
  const localD1 = (command, ...args) =>
    execFileSync(process.execPath, [cli, 'd1', command, 'DB', '--local', ...args], {
      stdio: 'pipe',
      env,
    })
  localD1('export', '--config', localConfig, '--output', dump)
  assert.ok(statSync(dump).size > 0)
  const prepared = join(tmp, 'ready.sql')
  execFileSync(process.execPath, ['scripts/prepare-d1.mjs', dump, prepared], { stdio: 'pipe', env })
  localD1('execute', '--persist-to', restored, '--file', prepared)
  await start(restored, { RIOT_SETUP_HASH: second.config.RIOT_SETUP_HASH })
  const recovered = (await api(undefined, 200, owner.session, query)).json.board
  assert.equal(recovered.group.id, group)
  assert.equal(recovered.group.games.length, 1)
  assert.equal(recovered.group.games[0].id, game)
  const fromPlayer = (await api(undefined, 200, entrant.session, updates + '&focus=' + game)).json
  assert.equal(fromPlayer.board.group.games[0].messages[0].text, 'See you on court')
  assert.deepEqual((await api(undefined, 200, entrant.session, audioQuery)).json.audio, clips)
  console.log('Restored a local D1 export with both members, their match, chat and clips.')
  // Start over with separate storage. Exercise both fresh-install paths and a code change.
  const fresh = join(tmp, 'fresh')
  await start(fresh, { RIOT_SETUP_CODE: 'short' })
  const index = await fetch(url)
  assert.match(await index.text(), /data-install="single"/)
  assert.equal(index.headers.get('x-content-type-options'), 'nosniff')
  assert.equal((await api(undefined, 200)).json.lobby.installation, 'missing')
  await api(payload, 400)
  await start(fresh, { RIOT_SETUP_CODE: secret })
  assert.equal((await api(undefined, 200)).json.lobby.installation, 'ready')
  await api({ op: 'verifySetup', setup: first.key }, 400)
  assert.deepEqual((await api({ op: 'verifySetup', setup: secret }, 200)).json, { verified: true })
  const club = await api(payload, 201)
  const pk = club.json.board.vapid
  assert.match(pk, /^B[\w-]{86}$/)
  assert.ok(!JSON.stringify(club.json).includes('privateKey'))
  await api(payload, 400)
  await start(fresh, { RIOT_INSTALL_HASH: first.config.RIOT_SETUP_HASH })
  const claimed = (await api(undefined, 200)).json
  assert.deepEqual(claimed.lobby, { installation: 'claimed', operator: false, groups: [] })
  payload.data.setup = first.key
  await api(payload, 400)
  assert.equal(
    (await api(undefined, 200, club.session, '?group=' + club.json.board.group.id)).json.board.vapid,
    pk,
  )
  await start(join(tmp, 'installer'), { RIOT_INSTALL_HASH: first.config.RIOT_SETUP_HASH })
  assert.equal((await api(undefined, 200)).json.lobby.installation, 'ready')
  await api(payload, 201)
  console.log(
    'Cloudflare installer verified · no default password, native code, private installer, single claim, stable alert key and safe redeployment.',
  )
  console.log(
    'Local Worker verified · private setup, D1 migrations, invite approval, booking, duplicate detection, chat deltas, restricted sessions and assets.',
  )
} finally {
  if (worker && worker.exitCode == null) {
    const done = once(worker, 'exit')
    worker.kill('SIGTERM')
    await done
  }
  rmSync(tmp, { recursive: true, force: true })
}
