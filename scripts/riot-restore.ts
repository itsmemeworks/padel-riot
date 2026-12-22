// Work offline on two trusted SQLite snapshots. First copy the newer one
// into a fresh private file, then repair only the requested match archive.
// Neither input is ever opened for writing. Never touch a live database.
import { DatabaseSync, backup, type SQLInputValue } from 'node:sqlite'
import { closeSync, openSync, rmSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { verifyRecords } from '../shared/rotation.js'
import type { Group, RecordOfDraw, Space } from '../shared/model.js'

type Row = Record<string, SQLInputValue>
const stop = (why: string): never => {
  throw Error(why)
}
function read(db: DatabaseSync, id: string) {
  const row = db.prepare('SELECT body,rev FROM riot_groups WHERE id=?').get(id)
  if (!row || typeof row.body !== 'string') return stop('Squad not found in both copies.')
  const state = JSON.parse(row.body) as {
    format: number
    deleted?: boolean
    club?: Group
    archive?: { space: Space }
  }
  if (
    state.format !== 2 ||
    state.deleted ||
    !state.archive ||
    state.club?.id !== id ||
    !state.club.publicKey
  )
    return stop('A current, non-deleted squad with an archive is required.')
  const matches = db
    .prepare(
      'SELECT squad,game,body,rev,starts,source,cup,resolves FROM riot_matches WHERE squad=? ORDER BY game',
    )
    .all(id)
  const draws = db
    .prepare('SELECT squad,game,body,seq FROM riot_draws WHERE squad=? ORDER BY game,seq')
    .all(id)
  return { row, matches, draws, space: state.archive.space, key: state.club.publicKey }
}
async function verify(source: ReturnType<typeof read>, id: string) {
  const { matches, draws, space, key } = source
  const bytes = (rows: Row[]) => rows.reduce((n, r) => n + Buffer.byteLength(String(r.body)), 0)
  if (
    matches.length !== space.matches ||
    bytes(matches) !== space.gameBytes ||
    bytes(draws) !== space.receiptBytes
  )
    stop('Saved sizes differ from the archive. Find a complete snapshot.')
  const chains = new Map<string, RecordOfDraw[]>()
  for (const row of matches) {
    const m = JSON.parse(String(row.body))
    if (
      m.id !== row.game ||
      row.squad !== id ||
      row.rev! > source.row.rev! ||
      row.starts !== (m.cancelled ? null : m.starts)
    )
      stop('Unexpected fixture in archive.')
    chains.set(m.id, [])
  }
  for (const row of draws) {
    const r = JSON.parse(String(row.body)) as RecordOfDraw
    const chain = chains.get(r.game)
    if (!chain || row.seq !== chain.length || r.game !== row.game || r.group !== id)
      return stop('Receipt does not belong to this fixture.')
    chain.push(r)
  }
  for (const list of chains.values())
    if (list.length && !(await verifyRecords(list, key))) stop('Draw verification failed.')
}
function missing(older: Row[], current: Row[]) {
  const index = (row: Row) => JSON.stringify([row.game, row.seq])
  const left = new Map(older.map((row) => [index(row), row]))
  for (const row of current) {
    if (!isDeepStrictEqual(left.get(index(row)), row))
      stop('Saved rows differ. A newer or edited record must not be overwritten.')
    left.delete(index(row))
  }
  return [...left.values()]
}
export async function repair(older: string, current: string, id: string, destination: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) stop('Supply the internal squad UUID, never an invitation link.')
  const target = openSync(destination, 'wx', 0o600)
  closeSync(target)
  let good = false
  const files: DatabaseSync[] = []
  try {
    const file = (name: string, readOnly = true) => {
      const db = new DatabaseSync(name, { readOnly, allowExtension: false })
      files.push(db)
      db.exec('PRAGMA trusted_schema=OFF')
      if (
        db
          .prepare(
            "SELECT 1 FROM sqlite_schema WHERE type='trigger' AND tbl_name IN ('riot_groups','riot_matches','riot_draws')",
          )
          .get()
      )
        stop('Unexpected database triggers.')
      return db
    }
    const old = file(older)
    old.exec('BEGIN')
    const source = read(old, id)
    await verify(source, id)
    const copy = file(current)
    await backup(copy, destination)
    const db = file(destination, false)
    db.exec('BEGIN IMMEDIATE')
    const newer = read(db, id)
    if (!isDeepStrictEqual(source.row, newer.row))
      stop('The target squad changed after this backup. Stop for a manual reconciliation.')
    const matches = missing(source.matches, newer.matches)
    const draws = missing(source.draws, newer.draws)
    if (!matches.length && !draws.length) stop('Nothing is missing from this squad.')
    const insertMatch = db.prepare(
      'INSERT INTO riot_matches(squad,game,body,rev,starts,source,cup,resolves) VALUES(?,?,?,?,?,?,?,?)',
    )
    for (const r of matches)
      insertMatch.run(id, r.game, r.body, r.rev, r.starts, r.source, r.cup, r.resolves)
    const insertDraw = db.prepare('INSERT INTO riot_draws(squad,game,body,seq) VALUES(?,?,?,?)')
    for (const r of draws) insertDraw.run(id, r.game, r.body, r.seq)
    const repaired = read(db, id)
    if (!isDeepStrictEqual(source, repaired)) stop('Verification failed.')
    await verify(repaired, id)
    // Force clients to refresh their local history, including missing rows
    // whose original match revision predates their saved cursor.
    const change = db
      .prepare(
        "UPDATE riot_groups SET body=json_set(body,'$.archive.socialAt',rev+1,'$.gameplayRev',rev+1),rev=rev+1 WHERE id=? AND rev=?",
      )
      .run(id, newer.row.rev)
    if (change.changes !== 1 || db.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok')
      stop('Database validation failed.')
    db.exec('COMMIT')
    good = true
    return { matches: matches.length, draws: draws.length }
  } finally {
    for (const file of files.reverse()) file.close()
    if (!good) rmSync(destination, { force: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [older, current, id, output, ...extra] = process.argv.slice(2)
  if (!output || extra.length)
    stop(
      'Usage: node --import tsx scripts/riot-restore.ts HEALTHY.sqlite NEWER.sqlite SQUAD_UUID NEW_COPY.sqlite',
    )
  try {
    const result = await repair(older, current, id, output)
    console.log('New isolated copy verified.', result)
  } catch (error) {
    console.error(
      'No input was changed.',
      error instanceof Error ? error.message : 'Check the snapshots.',
    )
    process.exitCode = 1
  }
}
