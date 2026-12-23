// Network only. No private response is cached by this service worker.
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
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('push', (e) => {
  let n = {}
  try {
    n = e.data.json()
  } catch {}
  if (!/^[a-f0-9-]{36}$/.test(n.group)) return
  e.waitUntil(
    self.registration.showNotification('Padel Riot', {
      body: headline(n),
      data: { group: n.group, game: n.game, windowId: n.windowId },
      tag: 'riot-' + n.id,
      icon: '/icon-192.png',
      badge: '/badge-96.png',
    }),
  )
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const { group, game, windowId } = e.notification.data
  const url = new URL(
    '/#s/' +
      group +
      (game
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
