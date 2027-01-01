// Lets the installed app open offline. Pages are network-first; built assets have hashed names, so cache-first is safe.
const CACHE = 'renovation-v1'
// The first visit's files load before this worker exists, so fetch the page and what it links to now.
self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const page = await fetch('./', { cache: 'reload' })
      if (!page.ok) throw new Error('Could not load the app')
      const files = [...(await page.clone().text()).matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1])
      await cache.addAll(files)
      await cache.put('./', page)
    })(),
  )
})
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
      // Some servers send "Vary: Origin", which would hide files saved at install from the page's own requests.
      const cached = await caches.match(e.request, { ignoreVary: true })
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
