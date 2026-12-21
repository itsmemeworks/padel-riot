import { archiveBudget } from './archive.js'
import { digest } from './api.js'
import { sendCounts } from './usage.js'
import { localAPI } from './mobile.js'
import { usableCode } from '../shared/install.js'
import { d1Store } from './store.js'
import type { Keys } from './push.js'
export interface Env {
  DB: D1Database
  ASSETS: Fetcher
  RIOT_SETUP_HASH?: string
  RIOT_SETUP_CODE?: string
  RIOT_INSTALL_HASH?: string
  RIOT_INSTALL?: string
  RIOT_ARCHIVE_MB?: string
  RIOT_VAPID?: string
  RIOT_USAGE?: string
}
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url)
    // Existing multi-squad installations keep using their operator-managed links.
    const singleInstall = env.RIOT_INSTALL === 'single' && !env.RIOT_SETUP_HASH
    if (url.pathname.startsWith('/api/')) {
      const code = env.RIOT_SETUP_CODE?.trim() || ''
      const setupHash = singleInstall
        ? code
          ? usableCode(code)
            ? await digest(code)
            : undefined
          : env.RIOT_INSTALL_HASH
        : env.RIOT_SETUP_HASH
      const keys: Keys | undefined = env.RIOT_VAPID ? JSON.parse(env.RIOT_VAPID) : undefined
      return localAPI(request, {
        store: d1Store(env.DB),
        reportUsage: env.RIOT_USAGE === 'off' ? undefined : sendCounts(),
        archiveBudget: archiveBudget(env.RIOT_ARCHIVE_MB),
        secure: url.protocol === 'https:',
        origin: url.origin,
        setupHash,
        singleInstall,
        keys,
        ip: request.headers.get('CF-Connecting-IP') || undefined,
        defer: (p) => ctx.waitUntil(p.catch(() => {})),
      })
    }
    const response = await env.ASSETS.fetch(request)
    // Keep invite fragments intact. The client picks setup, club or sign-in on bare visits.
    if (
      singleInstall &&
      url.pathname === '/' &&
      response.headers.get('content-type')?.includes('text/html')
    ) {
      return new HTMLRewriter()
        .on('html', {
          element(e) {
            e.setAttribute('data-install', 'single')
          },
        })
        .transform(response)
    }
    return response
  },
} satisfies ExportedHandler<Env>
