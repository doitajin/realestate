/* Minimal PWA service worker: offline-tolerant caching for the storefront.
 * - Same-origin GET requests only.
 * - NEVER intercepts: /admin (Payload), /api (REST + custom routes), Next internals.
 * - /_next/static/* (hashed, immutable): cache-first.
 * - Images/fonts: stale-while-revalidate.
 * - Navigations: network-first, generic offline fallback when unreachable.
 */
const VERSION = 'v2'
const STATIC_CACHE = `static-${VERSION}`
const RUNTIME_CACHE = `runtime-${VERSION}`

const OFFLINE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><style>body{font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;background:#f5f7f7;color:#1b2227;text-align:center;padding:24px}h1{font-size:1.25rem}</style></head><body><main><h1>You are offline</h1><p>Please check your connection and try again.</p></main></body></html>`

self.addEventListener('install', (event) => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  )
})

function isBypassed(url) {
  return (
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/media/') ||
    url.pathname.startsWith('/_next/webpack-hmr') ||
    url.pathname.includes('__nextjs')
  )
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (isBypassed(url)) return

  // Hashed build assets: immutable → cache-first
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE)
        const hit = await cache.match(request)
        if (hit) return hit
        const res = await fetch(request)
        if (res.ok) cache.put(request, res.clone())
        return res
      })(),
    )
    return
  }

  // Images & fonts: stale-while-revalidate
  if (request.destination === 'image' || request.destination === 'font') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME_CACHE)
        const hit = await cache.match(request)
        const network = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone())
            return res
          })
          .catch(() => hit)
        return hit || network
      })(),
    )
    return
  }

  // Pages & everything else: network-first, offline fallback for navigations
  event.respondWith(
    (async () => {
      try {
        return await fetch(request)
      } catch {
        if (request.mode === 'navigate') {
          return new Response(OFFLINE_HTML, {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
        }
        const hit = await caches.match(request)
        if (hit) return hit
        throw new Error('offline')
      }
    })(),
  )
})
