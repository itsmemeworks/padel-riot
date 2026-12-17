import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import type { Row, Store } from './store.js'
export function sqliteStore(file: string) {
  const db = new DatabaseSync(file)
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;')
  db.exec('CREATE TABLE IF NOT EXISTS riot_migrations(file TEXT PRIMARY KEY)')
  for (const filename of readdirSync('migrations')
    .filter((f) => /^\d+.*\.sql$/.test(f))
    .sort()) {
    if (db.prepare('SELECT 1 FROM riot_migrations WHERE file=?').get(filename)) continue
    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec(readFileSync('migrations/' + filename, 'utf8'))
      db.prepare('INSERT INTO riot_migrations VALUES(?)').run(filename)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  const store: Store = {
    async read(id) {
      return db.prepare('SELECT id,rev,body FROM riot_groups WHERE id=?').get(id) as unknown as
        | Row
        | undefined
    },
    async revision(id) {
      return db.prepare('SELECT rev FROM riot_groups WHERE id=?').get(id)?.rev as number | undefined
    },
    async insert(id, body, key) {
      return (
        db
          .prepare('INSERT OR IGNORE INTO riot_groups(id,rev,body,bootstrap) VALUES(?,1,?,?)')
          .run(id, body, key).changes === 1
      )
    },
    async save(id, rev, body) {
      return (
        db.prepare('UPDATE riot_groups SET rev=rev+1,body=? WHERE id=? AND rev=?').run(body, id, rev)
          .changes === 1
      )
    },
    async limit(bucket, until, now) {
      db.prepare('DELETE FROM riot_limits WHERE until <= ?').run(now)
      return db
        .prepare(
          'INSERT INTO riot_limits(bucket,count,until) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',
        )
        .get(bucket, until)!.count as number
    },
  }
  return { store, db }
}
