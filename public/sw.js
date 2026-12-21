/* Service Worker للأكاديمية الملكية — كاش بسيط لواجهات الأوفلاين بدون أي مكتبات خارجية */
const CACHE = 'royal-academy-v1'
const PRECACHE = ['/', '/manifest.webmanifest', '/icon.png', '/apple-icon.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE).catch(() => undefined)),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // لا نخزّن مسارات الـ API أو طلبات المزامنة
  if (url.pathname.startsWith('/api/')) return

  // الشبكة أولاً مع رجوع للكاش عند الفشل (مثالي للنت الضعيف)
  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone()
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined)
        return response
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('/'))),
  )
})
