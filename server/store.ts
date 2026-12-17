export interface Row {
  id: string
  rev: number
  body: string
}
export interface Store {
  read(id: string): Promise<Row | undefined>
  revision(id: string): Promise<number | undefined>
  insert(id: string, body: string, key: string | null): Promise<boolean>
  save(id: string, rev: number, body: string): Promise<boolean>
  limit(bucket: string, until: number, now: number): Promise<number>
}
export function d1Store(db: D1Database): Store {
  return {
    async read(id) {
      return (
        (await db.prepare('SELECT id,rev,body FROM riot_groups WHERE id=?').bind(id).first<Row>()) ??
        undefined
      )
    },
    async revision(id) {
      return (
        (await db.prepare('SELECT rev FROM riot_groups WHERE id=?').bind(id).first<number>('rev')) ??
        undefined
      )
    },
    async insert(id, body, key) {
      return (
        (
          await db
            .prepare('INSERT OR IGNORE INTO riot_groups(id,rev,body,bootstrap) VALUES (?,1,?,?)')
            .bind(id, body, key)
            .run()
        ).meta.changes === 1
      )
    },
    async save(id, rev, body) {
      return (
        (
          await db
            .prepare('UPDATE riot_groups SET rev=rev+1,body=? WHERE id=? AND rev=?')
            .bind(body, id, rev)
            .run()
        ).meta.changes === 1
      )
    },
    async limit(bucket, until, now) {
      await db.prepare('DELETE FROM riot_limits WHERE until <= ?').bind(now).run()
      return (
        (await db
          .prepare(
            'INSERT INTO riot_limits(bucket,count,until) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',
          )
          .bind(bucket, until)
          .first<number>('count')) ?? Infinity
      )
    },
  }
}
