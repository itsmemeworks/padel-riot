import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import { groupStore } from './store.js'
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
  const store = groupStore({
    async all<T>(q: { sql: string; args: (string | number | null)[] }) {
      return db.prepare(q.sql).all(...q.args) as T[]
    },
    async batch(stmts) {
      db.exec('BEGIN IMMEDIATE')
      try {
        let count = 0
        for (const q of stmts) count = Number(db.prepare(q.sql).run(...q.args).changes)
        db.exec('COMMIT')
        return count
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
  })
  return { db, store }
}
