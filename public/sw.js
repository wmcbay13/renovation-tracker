// Lets the installed app open offline. Pages are network-first; built assets have hashed names, so cache-first is safe.
const CACHE = 'renovation-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const hashed = url.pathname.includes('/assets/')
  const fromNetwork = async () => {
    const res = await fetch(e.request)
    if (res.ok) (await caches.open(CACHE)).put(e.request, res.clone())
    return res
  }
  e.respondWith(
    (async () => {
      const cached = await caches.match(e.request)
      if (hashed && cached) return cached
      try {
        return await fromNetwork()
      } catch (err) {
        if (cached) return cached
        throw err
      }
    })(),
  )
})
