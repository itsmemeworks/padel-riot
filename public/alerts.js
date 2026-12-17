// Network only. No private response is cached by this service worker.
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
      body: n.body || 'Your squad has an update',
      data: { group: n.group, game: n.game },
      tag: 'riot-' + n.id,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
    }),
  )
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const { group, game } = e.notification.data
  const url = new URL(
    '/#s/' + group + (game ? '/match/' + encodeURIComponent(game) : '/inbox'),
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
