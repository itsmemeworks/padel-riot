import { DatabaseSync, backup } from 'node:sqlite'
import { resolve, join } from 'node:path'
import { existsSync, mkdirSync, chmodSync, copyFileSync, constants } from 'node:fs'
const [op, path] = process.argv.slice(2)
const dir = resolve(process.env.RIOT_DATA || 'data'),
  file = join(dir, 'riot.sqlite')
process.umask(0o077)
function check(db) {
  if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok')
    throw Error('SQLite consistency check failed.')
  for (const { id, body } of db.prepare('SELECT id,body FROM riot_groups').iterate()) {
    const state = JSON.parse(body)
    if (state.deleted || (state.group && state.format === undefined)) continue
    const space = state.archive?.space
    if (state.format !== 2 || !space || state.club?.id !== id) throw Error('Unrecognised data format.')
    if (state.availabilityBytes !== undefined) {
      const polls = db
        .prepare('SELECT length(CAST(body AS BLOB)) AS bytes FROM riot_availability WHERE squad=?')
        .get(id)
      if (polls?.bytes !== state.availabilityBytes)
        throw Error('Availability data is missing or incomplete. Check the original database.')
    }
    if (space.styleBytes !== undefined) {
      const installed = db
        .prepare(
          'SELECT coalesce(sum(length(CAST(body AS BLOB))+length(CAST(audio AS BLOB))),0) AS bytes FROM riot_styles WHERE squad=?',
        )
        .get(id)
      if (installed.bytes !== space.styleBytes)
        throw Error('Squad style is missing or incomplete. Check the original database.')
    }
    for (const [table, key] of [
      ['riot_matches', 'gameBytes'],
      ['riot_chats', 'chatBytes'],
      ['riot_photos', 'photoBytes'],
      ['riot_draws', 'receiptBytes'],
    ]) {
      const stored = db
        .prepare(
          'SELECT count(*) AS rows,coalesce(sum(length(CAST(body AS BLOB))),0) AS bytes FROM ' +
            table +
            ' WHERE squad=?',
        )
        .get(id)
      if (stored.bytes !== space[key] || (key === 'gameBytes' && stored.rows !== space.matches))
        throw Error(
          'Archive data is incomplete. Use another snapshot and investigate the source database.',
        )
    }
  }
}
if (op === 'backup') {
  const out = resolve(
    path || 'backups/riot-' + new Date().toISOString().replace(/[:.]/g, '-') + '.sqlite',
  )
  if (!path) mkdirSync('backups', { recursive: true })
  if (!existsSync(file) || existsSync(out))
    throw Error('Check the source database and choose a new backup path.')
  const db = new DatabaseSync(file, { readOnly: true })
  await backup(db, out)
  db.close()
  chmodSync(out, 0o600)
  // Verify the immutable copy, so a concurrent result on the running
  // host cannot change the counters between verification queries.
  const copy = new DatabaseSync(out, { readOnly: true })
  check(copy)
  copy.close()
  console.log('Private snapshot saved to ' + out + '. Keep host.json safe separately.')
} else if (op === 'restore' && path) {
  if (['', '-wal', '-shm'].some((x) => existsSync(file + x)))
    throw Error('Stop the server and choose an empty RIOT_DATA directory.')
  const db = new DatabaseSync(resolve(path), { readOnly: true })
  check(db)
  db.close()
  mkdirSync(dir, { recursive: true })
  copyFileSync(resolve(path), file, constants.COPYFILE_EXCL)
  chmodSync(file, 0o600)
  console.log('Snapshot restored. Restore the matching host.json separately before restarting.')
} else throw Error('Usage: npm run backup [-- <newfile>] or npm run restore -- <snapshot>')
