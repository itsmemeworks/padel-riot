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
  db.prepare('SELECT id,rev,body FROM riot_groups LIMIT 1').get()
}
if (op === 'backup') {
  const out = resolve(
    path || 'backups/riot-' + new Date().toISOString().replace(/[:.]/g, '-') + '.sqlite',
  )
  if (!path) mkdirSync('backups', { recursive: true })
  if (!existsSync(file) || existsSync(out))
    throw Error('Check the source database and choose a new backup path.')
  const db = new DatabaseSync(file, { readOnly: true })
  check(db)
  await backup(db, out)
  db.close()
  chmodSync(out, 0o600)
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
