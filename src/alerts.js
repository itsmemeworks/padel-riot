// Only the public app shell can enter Cache Storage. Live data, invites,
// push messages and the private API always bypass this cache.
const headings = /* HEADINGS */ {}
// Older registrations carried a language in the script URL. New ones reuse
// the language already in the public shell name, including after a cold start.
const previous = new URL(self.location.href).searchParams.get('lang')
const known = (code) => code === 'en' || (typeof code === 'string' && Object.hasOwn(headings, code))
let selected = known(previous) ? previous : undefined
async function language() {
  if (selected) return selected
  try {
    for (const name of (await caches.keys()).reverse()) {
      const code = /^riot-shell-[a-f0-9]{16}-([a-z]{2})$/.exec(name)?.[1]
      if (known(code)) return (selected ??= code)
    }
  } catch {
    // Cache Storage may be unavailable. The open app can still set a language.
  }
  return (selected ??= 'en')
}
function headline(n, lang) {
  const words = headings[lang] || {}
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
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
const files = /* FILES */ []
const build = /* BUILD */ 'dev'
const prefix = 'riot-shell-'
const version = (lang) => prefix + build + '-' + lang
const shell = [
  '/',
  '/boot.js',
  '/fonts/anton.woff2',
  '/fonts/variable-dm-sans.woff2',
  '/wordmark-line-on-dark.svg',
  '/wordmark-line-on-light.svg',
  '/racket-on-dark.svg',
  '/racket-on-light.svg',
  '/favicon.svg',
  '/riot.webmanifest',
  ...files,
]
async function saveShell(lang) {
  const name = version(lang)
  if (!(await caches.match('/', { cacheName: name }))) {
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
    const assets = shell.slice(1).filter((path) => {
      const locale = /^\/assets\/(?:_riot-invite-)?([a-z]{2})-/.exec(path)?.[1]
      return !locale || locale === lang
    })
    const cache = await caches.open(name)
    try {
      await cache.addAll(assets.map(load))
      await cache.put('/', html)
    } catch (error) {
      await caches.delete(name)
      throw error
    }
  }
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== name) await caches.delete(key)
  }
}
// Do not let an older language finish downloading after the newer one and
// remove its files. The last complete shell stays usable during the switch.
let warming = Promise.resolve()
function warm(offline) {
  warming = warming
    .then(async () => {
      if (!files.length) return
      if (!offline && !(await caches.keys()).some((key) => key.startsWith(prefix))) return
      await saveShell(await language())
    })
    .catch(() => {
      /* Storage may be unavailable. Alerts still work. */
    })
  return warming
}
self.addEventListener('message', (event) => {
  // Open tabs may still be running the previous page bundle.
  if (event.data === 'riot-offline') return event.waitUntil(warm(true))
  if (event.data?.action !== 'riot-language' || !known(event.data.lang)) return
  selected = event.data.lang
  event.waitUntil(warm(event.data.offline === true))
})
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim().then(() => warm(false))))
async function shellResponse(request, path) {
  const saved = async () =>
    caches.match(path, { cacheName: version(await language()) }).catch(() => undefined)
  if (path.startsWith('/assets/')) {
    const file = await saved()
    if (file) return file
  }
  try {
    return await fetch(request)
  } catch (error) {
    const fallback = await saved()
    if (fallback) return fallback
    // A player can change language even with no reception. Until the new
    // download finishes, use only complete public files from this same build.
    const start = prefix + build + '-'
    for (const name of await caches.keys().catch(() => [])) {
      if (!name.startsWith(start) || !known(name.slice(start.length))) continue
      const options = { cacheName: name }
      const html = await caches.match('/', options)
      if (!html) continue
      const file = path === '/' ? html : await caches.match(path, options)
      if (file) return file
    }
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
    language().then((lang) =>
      self.registration.showNotification('Padel Riot', {
        body: headline(n, lang),
        data: { group: n.group, game: n.game, windowId: n.windowId, welcome: n.welcome === true },
        tag: 'riot-' + n.id,
        icon: '/icon-192.png',
        badge: '/badge-96.png',
      }),
    ),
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
