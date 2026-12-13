const CACHE_NAME = 'hairmap-v4'
const OFFLINE_URL = '/offline'

const PRECACHE_URLS = [
  '/offline',
  '/manifest.json',
]

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_URLS))
  )
  self.skipWaiting()
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('hairmap-') && k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  )
  self.clients.claim()
})

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.match(OFFLINE_URL)
      )
    )
    return
  }

  // RSC, API and framework assets use the browser's HTTP cache/network directly.
  // They were never stored here, so a CacheStorage lookup only delayed them.
  if (url.pathname === '/manifest.json' && !url.search) {
    event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)))
  }
})

self.addEventListener('push', event => {
  let data = {}
  try { const payload = event.data?.json(); if (payload && typeof payload === 'object') data = payload } catch { /* Use a generic notification for malformed payloads. */ }
  event.waitUntil(
    self.registration.showNotification(typeof data.title === 'string' ? data.title.slice(0, 100) : 'HairMap', {
      body: typeof data.body === 'string' ? data.body.slice(0, 300) : '',
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png',
      data: { url: notificationUrl(data.url) },
    })
  )
})

function notificationUrl(value) {
  try {
    if (typeof value !== 'string') return self.location.origin + '/log'
    const target = new URL(value, self.location.origin)
    return target.origin === self.location.origin && !target.username && !target.password ? target.href : self.location.origin + '/log'
  } catch { return self.location.origin + '/log' }
}

// Tap notification → open app at /log
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = notificationUrl(event.notification.data?.url)
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if (new URL(client.url).origin === self.location.origin && 'focus' in client && 'navigate' in client) {
          return client.navigate(url).then(() => client.focus())
        }
      }
      return clients.openWindow(url)
    })
  )
})
