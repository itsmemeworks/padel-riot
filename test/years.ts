// A decade at four matches a week. Uses real SQL, the production rules,
// signed receipts and the same paging client as the app. No live host.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { make } from './host.js'
import { mobile, type view } from '../server/mobile.js'
import { readFileSync, readdirSync, cpSync } from 'node:fs'
import { d1Store } from '../server/store.js'
import { getPlatformProxy } from 'wrangler'
import { season, fillPhotos, oldClub } from './season.js'
import { type Archive, decode, encode, track } from '../server/archive.js'
import { sqliteStore } from '../server/local.js'
import { history, localTime, HOUR, type Board, type Group } from '../shared/model.js'
import { leaderboard, tips, targets, recap, duos, selectPeriod } from '../shared/stats.js'
import { exportCSV } from '../shared/csv.js'
import { rotation, verifyRecords } from '../shared/rotation.js'
import { readClub } from '../src/history.js'

const fixtures = 2080
const dir = mkdtempSync(join(tmpdir(), 'padel-years-'))
const file = join(dir, 'riot.sqlite')
const { squad, db, rt, advance } = make(file, 16)
const worker = process.argv.includes('--worker')
const d1Path = join(dir, 'emulator')
const localD1 = (path: string) =>
  getPlatformProxy<{ DB: D1Database }>({
    configPath: 'wrangler.jsonc',
    persist: { path },
    remoteBindings: false,
    envFiles: [],
  })
let em: Awaited<ReturnType<typeof localD1>> | undefined
try {
  if (worker) {
    process.env.WRANGLER_SEND_METRICS = 'false'
    em = await localD1(d1Path)
    const d1 = em.env.DB
    for (const name of readdirSync('migrations')
      .filter((f) => f.endsWith('.sql'))
      .sort()) {
      const sql = readFileSync(join('migrations', name), 'utf8')
        .split('--> statement-breakpoint')
        .map((s) => s.trim())
        .filter(Boolean)
      await d1.batch(sql.map((q) => d1.prepare(q)))
    }
    rt.store = d1Store(d1)
    // Exercise the original, nearly full document on D1 as well as SQLite.
    // Two devices reading together must produce one committed upgrade.
    for (const n of [89, 90]) {
      const old = await oldClub(79, n, rt.store)
      try {
        const { group, admin, tablet, first, g, revision, other } = old
        const responses = await Promise.all([admin.get(), tablet.get()])
        for (const r of responses) {
          assert.equal(r.board!.revision, revision + 1)
          assert.deepEqual(
            r.board!.group.games.map(({ messageCount, ...game }) => {
              assert.equal(messageCount, game.messages?.length ?? 0)
              return game
            }),
            g.games,
          )
          // Both devices belong to the same organiser. The upgrade supplies a
          // court name for everyone but asks only this player to confirm theirs.
          assert.equal(r.board!.me, g.players[0].id)
          assert.deepEqual(
            r.board!.group.players,
            g.players.map((p) => ({
              ...p,
              courtName: p.name,
              ...(p.id === r.board!.me ? { confirmCourtName: true } : {}),
            })),
          )
        }
        await admin.write(
          { type: 'approve', game: first.id, round: first.review!.at, change: false },
          revision + 1,
        )
        assert.equal((await admin.get()).board!.group.games[0].review!.approved.length, 4)
        await admin.post({ op: 'revoke', id: other })
        await tablet.get(group, 403)
        await admin.post({ op: 'delete', confirm: g.name })
        for (const t of ['riot_matches', 'riot_chats', 'riot_draws', 'riot_photos'])
          assert.equal(
            await d1
              .prepare('SELECT count(*) AS n FROM ' + t + ' WHERE squad=?')
              .bind(group)
              .first<number>('n'),
            0,
          )
      } finally {
        old.db.close()
      }
    }
    console.log(
      'Local D1 · simultaneous legacy upgrades, final approvals and device revocations verified',
    )
  }
  const { group, admin, members } = await squad(16)
  const at = rt.now!()
  const get = async (q: string) => admin.hit(undefined, q)
  const rev = async () => (await rt.store.revision(group))!
  // Seed batches of records so the drill measures the storage and client
  // paths without spending hours reproducing thousands of individual taps.
  for (let offset = 0; offset < fixtures; offset += 80) {
    const original = (await rt.store.read(group))!
    const draft = decode<{ archive: Archive; group: Group; privateKey: JsonWebKey }>(original.body)
    const collect = track(draft)
    if (!offset) fillPhotos(draft.group)
    await season(draft.group, draft.privateKey, at, 80, offset)
    const delta = collect(original.rev + 1)
    assert.equal(delta.matches.length, 80)
    assert.equal(delta.chats.length, 80)
    assert.equal(delta.draws.length, 160)
    assert.ok(await rt.store.save(group, original.rev, encode(draft), delta))
  }
  const meta = (await rt.store.read(group))!.body
  assert.ok(Buffer.byteLength(meta) < 48000)
  let bytes = 0,
    pages = 0,
    compressed = 0
  const start = performance.now()
  const state = (
    await readClub(group, undefined, undefined, false, undefined, at, async (q) => {
      pages++
      const reply = await get(q)
      const data = JSON.stringify(reply)
      assert.ok(!data.includes('Thursday Club') && !data.includes('signature'))
      bytes += Buffer.byteLength(data)
      compressed += gzipSync(data).length
      return reply
    })
  ).board!
  const readMs = Math.round(performance.now() - start)
  const g = state.group,
    games = history(g, at)
  assert.equal(state.space?.matches, fixtures)
  assert.equal(games.length, fixtures)
  assert.ok(pages > 1)
  assert.equal(new Set(games.map((m) => m.id)).size, fixtures)
  assert.ok(games.every((m) => m.messageCount === 60 && !m.messages && !m.records.length))
  const stats = leaderboard(g.players, games)
  // A mobile player gets exactly one results page, all-time form and only
  // the focused thread, even when that game is on a different page.
  const lastPage = Math.ceil(fixtures / 24) - 1
  const nativeStart = performance.now()
  const compact = await mobile(
    new Request(
      'https://squad.example/api/mobile?group=' +
        group +
        '&page=999&stats=1&lens=1&focus=' +
        games[0].id,
      {
        headers: { 'X-Riot-Native': 'Android', 'X-Riot-Devices': admin.mobileHeader(group) },
      },
    ),
    rt,
  )
  assert.equal(compact.status, 200)
  const mobileBytes = await compact.text()
  const sheet = (JSON.parse(mobileBytes) as { club: ReturnType<typeof view> }).club
  const projectedMs = Math.round(performance.now() - nativeStart)
  assert.equal(sheet.page, lastPage)
  assert.equal(sheet.stats?.rivals.length, 120)
  assert.equal(sheet.stats?.badges.length, 70)
  assert.equal(sheet.season?.results.length, fixtures)
  assert.equal(Object.keys(sheet.season?.progress ?? {}).length, g.players.length)
  assert.ok(sheet.formWatch?.length)
  assert.ok(Buffer.byteLength(mobileBytes) < 1_000_000)
  assert.equal(sheet.historyCount, fixtures)
  assert.equal(sheet.matches.length, fixtures - lastPage * 24 + 1)
  assert.equal(
    sheet.matches.reduce((n, m) => n + m.messages.length, 0),
    60,
  )
  assert.equal(sheet.matches.at(-1)?.id, games[0].id)
  assert.equal(sheet.matches.at(-1)?.draws.length, 2)
  assert.deepEqual(
    sheet.standings.map((p) => [p.id, p.total, p.wins, p.rate, p.form]),
    stats.map((p) => [p.id, p.total, p.wins, p.rate, p.form]),
  )
  console.log('Mobile · all-time standings, last results page and a single focused chat', {
    projectedMs,
    bytes: Buffer.byteLength(mobileBytes),
  })
  assert.equal(
    stats.reduce((n, p) => n + p.total, 0),
    4 * fixtures,
  )
  assert.equal(
    stats.reduce((n, p) => n + p.wins, 0),
    2 * fixtures,
  )
  assert.equal(
    duos(g.players, games).reduce((n, d) => n + d.total, 0),
    2 * fixtures,
  )
  assert.equal(
    tips(g.players, games).reduce((n, p) => n + p.total, 0),
    16 * fixtures,
  )
  assert.equal(
    tips(g.players, games, true).reduce((n, p) => n + p.total, 0),
    12 * fixtures,
  )
  assert.equal(
    rotation(g).reduce((n, p) => n + p.rests, 0),
    12 * fixtures,
  )
  assert.ok(targets(g, state.me, at).some((t) => t.earned))
  const years = [...new Set(games.map((m) => m.day.slice(0, 4)))]
  assert.ok(years.length >= 10)
  for (const year of years)
    assert.equal(
      recap(g, year, undefined, at).games.length,
      games.filter((m) => m.day.startsWith(year)).length,
    )
  assert.ok(selectPeriod(g, 'year', at).length < fixtures)
  const csv = exportCSV(g, games)
  assert.equal(csv.split('\n').length, fixtures + 1)
  const oldest = games.at(-1)!.id
  const open = async (prev?: Board) =>
    (await readClub(group, prev, oldest, false, undefined, rt.now!(), get)).board!
  const detail = (await open(state)).group.games.at(-1)!
  assert.equal(detail.messages!.length, 60)
  assert.equal(Object.keys(detail.seen!).length, 16)
  assert.ok(await verifyRecords(detail.records, g.publicKey!))
  // An out-of-date client must not successfully write before being
  // told its single-response snapshot is too large.
  const reload = await admin.act(
    { type: 'post', game: oldest, text: 'From a previous build.' },
    400,
    state.revision,
  )
  assert.match(reload.error!, /Reload/)
  assert.equal(await rev(), state.revision)
  const changes = async () => admin.hit(undefined, '?group=' + group + '&sync=2&after=' + state.revision)
  await admin.write({ type: 'post', game: oldest, text: 'Still remember this one.' }, state.revision)
  const delta = await changes()
  assert.equal(delta.board!.group.games.length, 1)
  assert.ok(!JSON.stringify(delta).includes('Still remember this one.'))
  assert.ok(!JSON.stringify(delta).includes('data:image'))
  assert.equal(
    (await open(state)).group.games.at(-1)!.messages!.at(-1)!.text,
    'Still remember this one.',
  )
  const booked = await admin.write(
    {
      type: 'book',
      booking: { ...localTime(at + HOUR), minutes: 90, court: '4', link: '', venue: 'Riverside Padel' },
    },
    await rev(),
  )
  const game = booked.game!
  for (const client of members) await client.write({ type: 'answer', game, yes: true }, await rev())
  await admin.write({ type: 'lock', game, mode: 'rotation', friendly: true }, await rev())
  await admin.write({ type: 'pair', game }, await rev())
  const board = (await readClub(group, state, game, false, undefined, at, get)).board!
  const match = board.group.games[0]
  assert.equal(match.id, game)
  assert.ok(await verifyRecords(match.records, g.publicKey!))
  const four = match.slots.map((p) => members[g.players.findIndex((v) => v.id === p)])
  advance(HOUR * 3)
  await four[0].write(
    {
      type: 'score',
      game,
      score: {
        sets: [
          [6, 1],
          [6, 2],
        ],
        timed: false,
        tiebreak: false,
      },
    },
    await rev(),
  )
  for (const c of four.slice(1))
    await c.write({ type: 'approve', game, change: false, round: rt.now!() }, await rev())
  const final = await open(board)
  assert.equal(history(final.group, rt.now!()).length, fixtures + 1)
  const save = join(dir, 'snapshot.sqlite'),
    recover = join(dir, 'restored')
  let restored: ReturnType<typeof sqliteStore> | undefined
  if (em) {
    await em.dispose()
    em = undefined
    cpSync(d1Path, recover, { recursive: true })
    em = await localD1(recover)
    rt.store = d1Store(em.env.DB)
  } else {
    execFileSync(process.execPath, ['scripts/snapshot.mjs', 'backup', save], {
      env: { ...process.env, RIOT_DATA: dir },
    })
    db.close()
    execFileSync(process.execPath, ['scripts/snapshot.mjs', 'restore', save], {
      env: { ...process.env, RIOT_DATA: recover },
    })
    restored = sqliteStore(join(recover, 'riot.sqlite'))
    rt.store = restored.store
  }
  try {
    const after = await open()
    assert.deepEqual(after.space, final.space)
    assert.equal(exportCSV(after.group, history(after.group, rt.now!()).slice(1)), csv)
    assert.ok(await verifyRecords(after.group.games.at(-1)!.records, after.group.publicKey!))
    assert.equal(after.group.games.at(-1)!.messages!.at(-1)!.text, 'Still remember this one.')
    assert.equal(after.group.players.filter((p) => p.photo).length, 16)
    const usage = after.space!
    for (const [table, value] of [
      ['riot_matches', usage.gameBytes],
      ['riot_chats', usage.chatBytes],
      ['riot_draws', usage.receiptBytes],
      ['riot_photos', usage.photoBytes],
    ] as const) {
      const check = 'SELECT SUM(length(CAST(body AS BLOB))) AS bytes FROM ' + table
      const measured = em
        ? await em.env.DB.prepare(check).first<number>('bytes')
        : restored!.db.prepare(check).get()!.bytes
      assert.equal(measured, value, table + ' storage report')
    }
    console.log(
      (worker ? 'Local D1' : 'SQLite') +
        ' · decade verified · 16 players · ' +
        fixtures +
        ' fixtures · ' +
        fixtures * 60 +
        ' messages · ' +
        fixtures * 2 +
        ' signed receipts · next match confirmed · ' +
        (worker ? 'cold emulator copy verified' : 'backup restored'),
    )
    console.log(
      JSON.stringify({
        snapshotBytes: worker ? undefined : statSync(save).size,
        headerBytes: Buffer.byteLength(meta),
        pages,
        bytes,
        compressed,
        oneMatchUpdateBytes: Buffer.byteLength(JSON.stringify(delta)),
        readMs,
      }),
    )
  } finally {
    restored?.db.close()
  }
} finally {
  if (em) await em.dispose()
  if (db.isOpen) db.close()
  rmSync(dir, { recursive: true, force: true })
}
