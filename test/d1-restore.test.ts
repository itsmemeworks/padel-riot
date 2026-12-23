import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'

function prepare(input: string, check: (ready: string, rc: number | null) => void, existing?: string) {
  const dir = mkdtempSync(join(tmpdir(), 'riot-d1-'))
  try {
    const src = join(dir, 'squad.sql'),
      ready = join(dir, 'ready.sql')
    writeFileSync(src, input)
    if (existing) writeFileSync(ready, existing)
    const result = spawnSync(process.execPath, ['scripts/prepare-d1.mjs', src, ready], {
      encoding: 'utf8',
    })
    assert.equal(readFileSync(src, 'utf8'), input)
    assert.doesNotMatch(result.stdout + result.stderr, /private message/i)
    check(ready, result.status)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
const schema = 'CREATE TABLE "riot_groups" ("id" TEXT, "body" TEXT, "bootstrap" TEXT);' + '\n'
const quote = (s: string) => "'" + s.replaceAll("'", "''") + "'"
test('a D1 restore keeps large fields, quotes, chat and Unicode intact under the statement limit', () => {
  const chat = JSON.stringify({ text: "It's a private message 🎾; 'line'\r\n".repeat(6200) })
  const data = 'L’été à Séville 🇪🇸'.repeat(7200)
  const insert = (id: string, value: string) =>
    'INSERT INTO riot_groups VALUES(' + quote(id) + ',' + quote(value) + ',' + quote(data) + ');\n'
  prepare(schema + insert('first', chat) + insert('second', data), (dest, status) => {
    assert.equal(status, 0)
    const db = new DatabaseSync(':memory:')
    try {
      for (const line of readFileSync(dest, 'utf8').split('\n')) {
        assert.ok(Buffer.byteLength(line) < 100000)
        db.exec(line)
      }
      assert.deepEqual(
        db
          .prepare('SELECT * FROM riot_groups ORDER BY id')
          .all()
          .map((r) => Object.values(r)),
        [
          ['first', chat, data],
          ['second', data, data],
        ],
      )
      assert.deepEqual(
        db
          .prepare("SELECT name FROM sqlite_master WHERE type='table'")
          .all()
          .map((r) => r.name),
        ['riot_groups'],
      )
    } finally {
      db.close()
    }
  })
})
test('restore preparation fails closed for incomplete large records or an existing output file', () => {
  prepare(schema + "INSERT INTO riot_groups VALUES('id','private message", (dest, status) => {
    assert.notEqual(status, 0)
    assert.ok(!existsSync(dest))
  })
  prepare(
    schema + "INSERT INTO riot_groups VALUES('id','" + 'private message'.repeat(9500),
    (dest, status) => {
      assert.notEqual(status, 0)
      assert.ok(!existsSync(dest))
    },
  )
  prepare(
    schema + "INSERT INTO riot_groups VALUES('id','{}',NULL);\n",
    (dest, status) => {
      assert.notEqual(status, 0)
      assert.equal(readFileSync(dest, 'utf8'), 'original')
    },
    'original',
  )
})
