// Both hosts use the same statements. An approval, the match, new draw
// receipts and the revision that announces them always commit together.
export type Row = { id: string; rev: number; body: string; availability?: string | null }
export type StoredGame = { game: string; rev: number; body: string; messages: number }
export type Cursor = { rev: number; game: string }
export const PAGE = 160
type Value = string | number | null
type Query = { sql: string; args: Value[] }
type Driver = {
  all: <T>(query: Query) => Promise<T[]>
  // The final statement targets at most one row. D1 also counts writes
  // made by AFTER triggers. Only zero denotes a missed guard.
  batch: (queries: Query[]) => Promise<number>
}
export type Changes = {
  matches: [
    game: string,
    body: string,
    starts: number | null,
    source: string | null,
    cup: string | null,
    resolves: number | null,
  ][]
  chats: [string, string, number][]
  draws: [string, string, number][]
  photos: [string, string][]
  removePhotos: string[]
  style?: { body: string; audio?: string } | null
  availability?: string | null
  clearChat?: boolean
  prune?: ChatExpiry
  clearPhotos?: boolean
  wake?: number | null
  destroy?: boolean
  // Only cloud deployments use the membership tables.
  unlink?: { player: string } | 'squad'
}
export function changes(): Changes {
  return { matches: [], chats: [], draws: [], photos: [], removePhotos: [] }
}
const query = (sql: string, ...args: Value[]): Query => ({ sql, args })
export type ChatExpiry = { before: number; excluding?: string[] }
// Remove complete threads only. A new post protects the entire conversation,
// even if the match was played years ago. Ignore ongoing and disputed games.
const olderThreads = `squad=? AND game NOT IN (SELECT value FROM json_each(?)) AND game IN (
 SELECT game FROM riot_matches WHERE squad=? AND starts<? AND
 (resolves IS NULL OR resolves<=?) AND json_type(body,'$.score')='object'
) AND NOT EXISTS(SELECT 1 FROM json_each(riot_chats.body,'$.messages')
  WHERE coalesce(json_extract(value,'$.at'),?)>=?)`
const expiryArgs = (id: string, { before, excluding }: ChatExpiry): Value[] => [
  id,
  JSON.stringify(excluding ?? []),
  id,
  before,
  before,
  before,
  before,
]
// Guard every write with the same old revision. The header update runs
// last. No other writer can interleave inside a SQLite transaction / D1 batch.
function commit(id: string, rev: number, body: string, delta: Changes) {
  const jobs: Query[] = []
  const guard = 'EXISTS (SELECT 1 FROM riot_groups WHERE id=? AND rev=?)'
  const clear = (table: string) =>
    jobs.push(query('DELETE FROM ' + table + ' WHERE squad=? AND ' + guard, id, id, rev))
  if (delta.unlink) {
    // Never discard an entitlement belonging to another linked squad. Delete
    // its encrypted evidence only when the player leaves their final squad.
    const all = delta.unlink === 'squad'
    const filter = all ? 'squad=?' : 'squad=? AND player=?'
    const params = delta.unlink === 'squad' ? [id] : [id, delta.unlink.player]
    jobs.push(
      query(
        'DELETE FROM cloud_receipts WHERE account IN (SELECT account FROM cloud_members WHERE ' +
          filter +
          ') AND NOT EXISTS (SELECT 1 FROM cloud_members AS other WHERE other.account=cloud_receipts.account AND other.squad<>?) AND ' +
          guard,
        ...params,
        id,
        id,
        rev,
      ),
      query('DELETE FROM cloud_members WHERE ' + filter + ' AND ' + guard, ...params, id, rev),
      query('DELETE FROM cloud_support WHERE ' + filter + ' AND ' + guard, ...params, id, rev),
    )
  }
  if (delta.destroy) {
    for (const table of [
      'riot_matches',
      'riot_draws',
      'riot_chats',
      'riot_photos',
      'riot_styles',
      'riot_availability',
      'riot_wakes',
    ])
      clear(table)
  } else {
    if (delta.wake === null) clear('riot_wakes')
    else if (delta.wake !== undefined)
      jobs.push(
        query(
          'INSERT OR REPLACE INTO riot_wakes(squad,due) SELECT ?,? WHERE ' + guard,
          id,
          delta.wake,
          id,
          rev,
        ),
      )
    if (delta.availability === null) clear('riot_availability')
    else if (delta.availability !== undefined)
      jobs.push(
        query(
          'INSERT OR REPLACE INTO riot_availability(squad,body) SELECT ?,? WHERE ' + guard,
          id,
          delta.availability,
          id,
          rev,
        ),
      )
    if (delta.style === null) clear('riot_styles')
    else if (delta.style) {
      const { body: style, audio } = delta.style
      jobs.push(
        audio === undefined
          ? query('UPDATE riot_styles SET body=? WHERE squad=? AND ' + guard, style, id, id, rev)
          : query(
              'INSERT OR REPLACE INTO riot_styles(squad,body,audio) SELECT ?,?,? WHERE ' + guard,
              id,
              style,
              audio,
              id,
              rev,
            ),
      )
    }
    if (delta.clearChat) clear('riot_chats')
    else if (delta.prune)
      jobs.push(
        query(
          'DELETE FROM riot_chats WHERE ' + olderThreads + ' AND ' + guard,
          ...expiryArgs(id, delta.prune),
          id,
          rev,
        ),
      )
    if (delta.clearPhotos) clear('riot_photos')
    for (const p of delta.removePhotos)
      jobs.push(query('DELETE FROM riot_photos WHERE squad=? AND player=? AND ' + guard, id, p, id, rev))
    // Parameter counts stay below 100, including a full history import
    // or an old squad being unpacked on its first authenticated visit.
    const write = (table: string, columns: string, rows: Value[][], append = false) => {
      if (!rows.length) return
      const size = Math.floor(97 / rows[0].length)
      for (let i = 0; i < rows.length; i += size) {
        const chunk = rows.slice(i, i + size)
        const params = '(' + chunk[0].map(() => '?').join(',') + ')'
        const values = chunk.map(() => params).join(',')
        jobs.push(
          query(
            (append ? 'INSERT' : 'INSERT OR REPLACE') +
              ' INTO ' +
              table +
              '(squad,' +
              columns +
              ') SELECT ?, * FROM (VALUES ' +
              values +
              ') WHERE ' +
              guard,
            id,
            ...chunk.flat(),
            id,
            rev,
          ),
        )
      }
    }
    write(
      'riot_matches',
      'game,body,starts,source,cup,resolves,rev',
      delta.matches.map((row) => [...row, rev + 1]),
    )
    write('riot_chats', 'game,body,count', delta.chats)
    write('riot_draws', 'game,body,seq', delta.draws, true)
    write('riot_photos', 'player,body', delta.photos)
  }
  jobs.push(query('UPDATE riot_groups SET rev=rev+1,body=? WHERE id=? AND rev=?', body, id, rev))
  return jobs
}
export function groupStore(driver: Driver) {
  const one = async <T>(q: Query): Promise<T | undefined> => (await driver.all<T>(q))[0]
  return {
    // A waiting photo is private until the organiser accepts the request.
    // Read its contents only on that path, never on every board refresh.
    requestPhoto: async (_id: string, _request: string, value: string) => value,
    dueChanges: (at: number) =>
      driver.all<{ squad: string }>(
        query('SELECT squad FROM riot_wakes WHERE due<=? ORDER BY due LIMIT 12', at),
      ),
    // Tombstones count too. Changing a secret or deleting a club must never reopen the installer.
    expired: async (id: string, policy: ChatExpiry) =>
      (await one<{ count: number; bytes: number }>(
        query(
          'SELECT count(*) AS count, coalesce(sum(length(CAST(body AS BLOB))),0) AS bytes FROM riot_chats WHERE ' +
            olderThreads,
          ...expiryArgs(id, policy),
        ),
      ))!,
    occupied: async (bootstrap?: string) =>
      !!(await one(
        bootstrap === undefined
          ? query('SELECT 1 FROM riot_groups LIMIT 1')
          : query('SELECT 1 FROM riot_groups WHERE bootstrap=? LIMIT 1', bootstrap),
      )),
    // Read the most recent committed counters and totals in one snapshot.
    // Revocation or switching to a new sharing key invalidates queued work.
    usage: (id: string, at: number, key: string) =>
      one<{ matches: number; confirmed: number; visits: number; rev: number; counts: string }>(
        query(
          `SELECT g.rev,json_extract(g.body,'$.usage') AS counts,
        (SELECT count(*) FROM riot_matches m WHERE m.squad=g.id AND m.starts IS NOT NULL) AS matches,
        (SELECT count(*) FROM riot_matches m WHERE m.squad=g.id AND m.starts IS NOT NULL AND (m.resolves IS NULL OR m.resolves<=?)) AS confirmed,
        (SELECT min(2,count(DISTINCT json_extract(m.body,'$.day'))) FROM riot_matches m
          WHERE m.squad=g.id AND m.starts IS NOT NULL AND (m.resolves IS NULL OR m.resolves<=?)
            AND coalesce(json_extract(m.body,'$.imported'),0)=0
            AND json_type(m.body,'$.score')='object') AS visits
       FROM riot_groups g WHERE g.id=? AND json_extract(g.body,'$.reporting.token')=?`,
          at,
          at,
          id,
          key,
        ),
      ),
    // Cancelled bookings have no indexed start. Read just one number, even for a long history.
    nextStart: async (id: string, at: number) =>
      (
        await one<{ starts: number }>(
          query(
            'SELECT starts FROM riot_matches WHERE squad=? AND starts>=? ORDER BY starts LIMIT 1',
            id,
            at,
          ),
        )
      )?.starts,
    // Delivery, credentials and invites still read just the small header. A board or
    // write sees that header and its ballots at the same revision in one statement.
    read: (id: string, withPolls = false) =>
      one<Row>(
        query(
          withPolls
            ? 'SELECT g.id,g.rev,g.body,a.body AS availability FROM riot_groups g LEFT JOIN riot_availability a ON a.squad=g.id WHERE g.id=?'
            : 'SELECT id,rev,body FROM riot_groups WHERE id=?',
          id,
        ),
      ),
    revision: async (id: string) =>
      (await one<{ rev: number }>(query('SELECT rev FROM riot_groups WHERE id=?', id)))?.rev,
    insert: async (id: string, body: string, key: string | null, portrait?: [string, string]) =>
      (await driver.batch([
        query(
          'INSERT OR IGNORE INTO riot_groups(id,rev,body,bootstrap) VALUES (?,1,?,?)',
          id,
          body,
          key,
        ),
        // Both writes share a transaction. A consumed installation code
        // cannot leave a photo behind when the header insert is ignored.
        ...(portrait
          ? [
              query(
                'INSERT INTO riot_photos(squad,player,body) SELECT id,?,? FROM riot_groups WHERE id=? AND rev=1 AND body=?',
                portrait[0],
                portrait[1],
                id,
                body,
              ),
            ]
          : []),
      ])) > 0,
    save: async (id: string, rev: number, body: string, delta = changes()) =>
      (await driver.batch(commit(id, rev, body, delta))) > 0,
    page: (id: string, cursor: Cursor, limit = PAGE) =>
      driver.all<StoredGame>(
        query(
          `SELECT m.game,m.rev,m.body,COALESCE(c.count,0) AS messages
      FROM riot_matches AS m LEFT JOIN riot_chats AS c ON c.squad=m.squad AND c.game=m.game
      WHERE m.squad=? AND (m.rev,m.game)>(?,?) ORDER BY m.rev,m.game LIMIT ?`,
          id,
          cursor.rev,
          cursor.game,
          limit,
        ),
      ),
    game: (id: string, game: string) =>
      one<StoredGame>(
        query(
          `SELECT m.game,m.rev,m.body,COALESCE(c.count,0) AS messages
      FROM riot_matches AS m LEFT JOIN riot_chats AS c ON c.squad=m.squad AND c.game=m.game
      WHERE m.squad=? AND m.game=?`,
          id,
          game,
        ),
      ),
    // Keep a booking or an import independent of the number of past seasons.
    // UNION lets each lookup use its own index, including on older SQLite.
    lookup: (
      id: string,
      filter: {
        game?: string
        simultaneous?: boolean
        times?: number[]
        sources?: string[]
        cup?: string
        unresolvedAt?: number
      },
    ) => {
      const parts: string[] = []
      const params: Value[] = []
      function add(condition: string, value: Value) {
        parts.push('SELECT game FROM riot_matches WHERE squad=? AND ' + condition)
        params.push(id, value)
      }
      if (filter.game) add('game=?', filter.game)
      if (filter.game && filter.simultaneous) {
        parts.push(
          'SELECT game FROM riot_matches WHERE squad=? AND starts=(SELECT starts FROM riot_matches WHERE squad=? AND game=?)',
        )
        params.push(id, id, filter.game)
      }
      if (filter.times?.length)
        add('starts IN (SELECT value FROM json_each(?))', JSON.stringify(filter.times))
      if (filter.sources?.length)
        add('source IN (SELECT value FROM json_each(?))', JSON.stringify(filter.sources))
      if (filter.cup) add('cup=?', filter.cup)
      if (filter.unresolvedAt !== undefined) add('resolves>?', filter.unresolvedAt)
      if (!parts.length) return Promise.resolve([])
      return driver.all<StoredGame>(
        query(
          'SELECT game,rev,body,0 AS messages FROM riot_matches WHERE squad=? AND game IN (' +
            parts.join(' UNION ') +
            ')',
          id,
          ...params,
        ),
      )
    },
    // Only structural fields for recent form. Avoid loading links,
    // chats, unconfirmed predictions, or years of previous match data.
    recentResults: (id: string, before: number, now: number) =>
      driver.all<{ starts: number; slots: string; score: string }>(
        query(
          `SELECT starts,json_extract(body,'$.slots') AS slots,json_extract(body,'$.score') AS score
         FROM riot_matches WHERE squad=? AND starts<? AND (resolves IS NULL OR resolves<=?)
         ORDER BY starts DESC,game LIMIT 120`,
          id,
          before,
          now,
        ),
      ),
    // Rotation only requires the four on court and the players who took
    // a turn out. Don't pull old predictions, links, scores or messages.
    turns: (id: string, before: number, after: string, limit: number) =>
      driver.all<{ game: string; starts: number; slots: string; rested: string; mix: string | null }>(
        query(
          `SELECT game,starts,json_extract(body,'$.slots') AS slots,json_extract(body,'$.rested') AS rested,json_extract(body,'$.mix') AS mix
        FROM riot_matches WHERE squad=? AND game>? AND starts<? ORDER BY game LIMIT ?`,
          id,
          after,
          before,
          limit,
        ),
      ),
    style: (id: string) =>
      one<{ body: string }>(query('SELECT body FROM riot_styles WHERE squad=?', id)),
    audio: (id: string) =>
      one<{ audio: string }>(query('SELECT audio FROM riot_styles WHERE squad=?', id)),
    photos: (id: string) =>
      driver.all<{ player: string; body: string }>(
        query('SELECT player,body FROM riot_photos WHERE squad=?', id),
      ),
    // The only repeated text returned to Wrapped is the single opted-in
    // post. Normal board reads do not open any historical threads.
    excuses: (id: string) =>
      driver.all<{ game: string; post: string }>(
        query(
          `SELECT m.body AS game, p.value AS post
       FROM riot_chats c JOIN riot_matches m ON m.squad=c.squad AND m.game=c.game
       JOIN json_each(c.body,'$.messages') p
       WHERE c.squad=? AND instr(c.body,'"excuse":true')>0 AND json_extract(p.value,'$.excuse')=1`,
          id,
        ),
      ),
    chats: (id: string, game?: string) =>
      driver.all<{ game: string; body: string }>(
        game === undefined
          ? query('SELECT game,body FROM riot_chats WHERE squad=?', id)
          : query('SELECT game,body FROM riot_chats WHERE squad=? AND game=?', id, game),
      ),
    // Only the final entry for each requested match. One indexed seek per
    // open lineup, irrespective of the size of the signed history.
    lastDraws: (id: string, games: string[]) =>
      driver.all<{ game: string; body: string | null }>(
        query(
          `SELECT j.value AS game,
          (SELECT d.body FROM riot_draws d WHERE d.squad=? AND d.game=j.value ORDER BY d.seq DESC LIMIT 1) AS body
          FROM json_each(?) AS j`,
          id,
          JSON.stringify(games),
        ),
      ),
    draws: (id: string, game?: string) =>
      driver.all<{ game: string; body: string }>(
        game === undefined
          ? query('SELECT game,body FROM riot_draws WHERE squad=? ORDER BY game,seq', id)
          : query('SELECT game,body FROM riot_draws WHERE squad=? AND game=? ORDER BY seq', id, game),
      ),
    async limit(bucket: string, until: number, now: number) {
      const count = await one<{ count: number }>(
        query(
          'INSERT INTO riot_limits(bucket,count,until) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',
          bucket,
          until,
        ),
      )
      if (count?.count === 1)
        await driver.batch([query('DELETE FROM riot_limits WHERE until <= ?', now)])
      return count?.count ?? Infinity
    },
  }
}
export type Store = ReturnType<typeof groupStore>
export function d1Store(db: D1Database, measure?: (meta: D1Result['meta']) => void): Store {
  const prepare = ({ sql, args }: Query) => db.prepare(sql).bind(...args)
  return groupStore({
    async all<T>(stmt: Query) {
      const result = await prepare(stmt).all<T>()
      measure?.(result.meta)
      return result.results
    },
    async batch(stmts) {
      const result = await db.batch(stmts.map(prepare))
      if (measure) for (const row of result) measure(row.meta)
      return result.at(-1)!.meta.changes
    },
  })
}
