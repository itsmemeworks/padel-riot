// Only the public app shell can enter Cache Storage. Live data, invites,
// push messages and the private API always bypass this cache.
const headings = /* HEADINGS */ {}
const lang = new URL(self.location.href).searchParams.get('lang') || 'en'
const words = Object.hasOwn(headings, lang) ? headings[lang] : {}
function headline(n) {
  const key = n.copy?.key || n.body || 'Your squad has an update'
  if (!Object.hasOwn(words, key) || (!n.copy && key.includes('{'))) return n.body || key
  return words[key].replace(/\{(\d+)\}/g, (_, i) => {
    const value = n.copy.values[Number(i)]
    return typeof value === 'object'
      ? new Date(value.day + 'T12:00:00Z').toLocaleDateString(lang, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
        })
      : String(value)
  })
}
self.addEventListener('install', () => self.skipWaiting())
const files = /* FILES */ []
const build = /* BUILD */ 'dev'
const prefix = 'riot-shell-'
const language = Object.hasOwn(headings, lang) ? lang : 'en'
const version = prefix + build + '-' + language
const shell = [
  '/',
  '/boot.js',
  '/fonts/anton.woff2',
  '/fonts/variable-dm-sans.woff2',
  '/wordmark-line-on-dark.svg',
  '/wordmark-line-on-light.svg',
  '/racket-on-dark.svg',
  '/racket-on-light.svg',
  '/logo.svg',
  '/riot.webmanifest',
  ...files.filter((path) => {
    const locale = /^\/assets\/(?:_riot-invite-)?([a-z]{2})-/.exec(path)?.[1]
    return !locale || locale === language
  }),
]
let warming
async function saveShell() {
  const cache = await caches.open(version)
  if (!(await cache.match('/'))) {
    // Root HTML must match this build, including across a rolling upgrade.
    // Publish the entry point last so a partial download is never used.
    const load = (path) =>
      new Request(new URL(path, self.location.href), {
        credentials: 'omit',
        cache: 'reload',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
      })
    const html = await fetch(load('/'))
    if (!html.ok || !html.headers.get('content-type')?.includes('text/html')) return
    const entry = (await html.clone().text()).match(/src="(\/assets\/index-[\w-]+\.js)"/)?.[1]
    if (!entry || !files.includes(entry)) return
    await cache.addAll(shell.slice(1).map(load))
    await cache.put('/', html)
  }
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== version) await caches.delete(key)
  }
}
function warm() {
  if (!warming)
    warming = saveShell()
      .catch(() => {
        /* Storage may be unavailable. Alerts still work. */
      })
      .finally(() => {
        warming = undefined
      })
  return warming
}
self.addEventListener('message', (event) => {
  if (files.length && event.data === 'riot-offline') event.waitUntil(warm())
})
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      await self.clients.claim()
      if (files.length && (await caches.keys().catch(() => [])).some((k) => k.startsWith(prefix)))
        await warm()
    })(),
  ),
)
async function shellResponse(request, path) {
  const saved = () => caches.match(path, { cacheName: version }).catch(() => undefined)
  if (path.startsWith('/assets/')) {
    const file = await saved()
    if (file) return file
  }
  try {
    return await fetch(request)
  } catch (error) {
    const fallback = await saved()
    if (fallback) return fallback
    throw error
  }
}
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (!files.length || request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.search) return
  if (request.mode === 'navigate' && ['/', '/index.html', '/open'].includes(url.pathname)) {
    event.respondWith(shellResponse(request, '/'))
  } else if (url.pathname !== '/' && shell.includes(url.pathname)) {
    event.respondWith(shellResponse(request, url.pathname))
  }
})
self.addEventListener('push', (e) => {
  let n = {}
  try {
    n = e.data.json()
  } catch {}
  if (!/^[a-f0-9-]{36}$/.test(n.group)) return
  e.waitUntil(
    self.registration.showNotification('Padel Riot', {
      body: headline(n),
      data: { group: n.group, game: n.game, windowId: n.windowId, welcome: n.welcome === true },
      tag: 'riot-' + n.id,
      icon: '/icon-192.png',
      badge: '/badge-96.png',
    }),
  )
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const { group, game, windowId, welcome } = e.notification.data
  const url = new URL(
    '/#s/' +
      group +
      (welcome
        ? '/start'
        : game
          ? '/match/' + encodeURIComponent(game)
          : windowId
            ? '/find/' + encodeURIComponent(windowId)
            : '/inbox'),
    self.location.origin,
  )
  e.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const tab = windows.find((w) => new URL(w.url).hash.startsWith('#s/' + group))
      if (tab) {
        await tab.focus()
        tab.postMessage({ action: 'riot-open', hash: url.hash })
        return
      }
      await self.clients.openWindow(url.href)
    })(),
  )
})
