import { archiveBudget } from './archive.js'
import { handle } from './api.js'
import { d1Store } from './store.js'
import type { Keys } from './push.js'
interface Env {
  DB: D1Database
  ASSETS: Fetcher
  RIOT_SETUP_HASH?: string
  RIOT_ARCHIVE_MB?: string
  RIOT_VAPID?: string
}
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url)
    if (url.pathname === '/api/riot') {
      const keys: Keys | undefined = env.RIOT_VAPID ? JSON.parse(env.RIOT_VAPID) : undefined
      return handle(request, {
        store: d1Store(env.DB),
        archiveBudget: archiveBudget(env.RIOT_ARCHIVE_MB),
        secure: url.protocol === 'https:',
        origin: url.origin,
        setupHash: env.RIOT_SETUP_HASH,
        keys,
        ip: request.headers.get('CF-Connecting-IP') || undefined,
        defer: (p) => ctx.waitUntil(p.catch(() => {})),
      })
    }
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
