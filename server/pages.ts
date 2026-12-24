// Dashboard-only, prebundled Pages entry point. No account credentials or Node runtime.
import { flushLateChanges } from './api.js'
import { d1Store } from './store.js'
import worker, { type Env } from './worker.js'

declare const __RIOT_PACK_DIGEST__: string
declare const __RIOT_D1_MIGRATIONS__: { file: string; statements: string[] }[]
const migrations = __RIOT_D1_MIGRATIONS__
const ready = new WeakSet<D1Database>()
const checked = new WeakMap<D1Database, number>()

async function prepare(db: D1Database) {
  if (ready.has(db)) return true
  const tables = (
    await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all<{ name: string }>()
  ).results
    .map((t) => t.name)
    .filter((name) => !name.startsWith('sqlite_') && !name.startsWith('_cf_'))
  // Never change an unrelated database, even if it already has its own migration table.
  const tracked = tables.includes('d1_migrations') && tables.includes('riot_browser_install')
  if (tables.length && !tracked) return false
  const history = async () =>
    (await db.prepare('SELECT name FROM d1_migrations ORDER BY id').all<{ name: string }>()).results.map(
      (row) => row.name,
    )
  const applied = tracked ? await history() : []
  if (applied.some((file, i) => migrations[i]?.file !== file)) return false
  const jobs = tracked
    ? []
    : [
        db.prepare('CREATE TABLE riot_browser_install (version INTEGER PRIMARY KEY)'),
        db.prepare(
          'CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)',
        ),
      ]
  for (const { file, statements } of migrations.slice(applied.length)) {
    jobs.push(
      ...statements.map((s) => db.prepare(s)),
      db.prepare('INSERT INTO d1_migrations(name) VALUES (?)').bind(file),
    )
  }
  if (jobs.length) {
    try {
      await db.batch(jobs)
    } catch (e) {
      // An overlapping first visit may already have committed exactly these migrations.
      const complete = await history().catch(() => [])
      if (
        complete.length !== migrations.length ||
        complete.some((file, i) => migrations[i]?.file !== file)
      )
        throw e
    }
  }
  ready.add(db)
  return true
}

function setupNeeded(request: Request, installation: 'database' | 'wrong-database' | 'unavailable') {
  const lobby =
    new URL(request.url).pathname === '/api/riot' &&
    request.method === 'GET' &&
    !new URL(request.url).searchParams.has('group')
  return Response.json(
    lobby
      ? { lobby: { installation, groups: [], operator: false } }
      : { error: 'Finish the database connection before opening this squad.' },
    {
      status: lobby ? 200 : 503,
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    },
  )
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/_worker.js')) return new Response(null, { status: 404 })
    if (url.pathname.startsWith('/api/')) {
      if (!env.DB) return setupNeeded(request, 'database')
      try {
        if (!(await prepare(env.DB))) return setupNeeded(request, 'wrong-database')
      } catch {
        return setupNeeded(request, 'unavailable')
      }
      // Pages ZIPs have no cron entry point. An incoming request can pick
      // up changes that became due while the site was idle.
      const now = Date.now()
      if ((checked.get(env.DB) ?? 0) <= now) {
        checked.set(env.DB, now + 60000)
        ctx.waitUntil(flushLateChanges({ store: d1Store(env.DB) }))
      }
    }
    const digest = __RIOT_PACK_DIGEST__
    return worker.fetch(
      request,
      {
        ...env,
        ASSETS: env.ASSETS,
        DB: env.DB,
        RIOT_INSTALL: 'single',
        RIOT_SETUP_HASH: undefined,
        RIOT_SETUP_CODE: env.RIOT_SETUP_CODE,
        RIOT_INSTALL_HASH: /^[a-zA-Z0-9+/]{43}=$/.test(digest) ? digest : undefined,
      },
      ctx,
    )
  },
} satisfies ExportedHandler<Env>
