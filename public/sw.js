/* Minimal PWA service worker: offline-tolerant caching for the storefront.
 * - Same-origin GET requests only.
 * - NEVER intercepts: /admin (Payload), /api (REST + custom routes), Next internals.
 * - /_next/static/* (hashed, immutable): cache-first.
 * - Images/fonts: stale-while-revalidate.
 * - Navigations: network-first, generic offline fallback when unreachable.
 *
 * ## Rule 1: a passthrough branch must NOT call `respondWith`
 *
 * `respondWith` only accepts a promise of a `Response`. A branch that does not
 * produce one must be a plain `return` — *before* anything is passed in. The
 * old code re-entered the generic branch for non-navigation requests and threw
 * `new Error('offline')` from inside `respondWith`, which rejects the promise
 * the page is awaiting and surfaces as an `Uncaught (in promise)` at
 * <origin>/sw.js. It also masked the real network error (`TypeError: Failed to
 * fetch`) that the caller used to see.
 *
 * ## Rule 2: never leave a `respondWith` branch without a Response
 *
 * A branch whose only outcomes are a Response *or* no promise at all
 * (`return undefined` / `return null`) is worse than the throw: the page's
 * fetch never settles and the handler emits "... did not respond with a
 * Response within the timeout period". Every `respondWith` needs a total
 * function — hence the `Response.error()` fallback below.
 *
 * ## Rule 3: transient failures are passthroughs, not cache writes
 *
 * Only a network error (`TypeError`) means "offline"; a 5xx means the origin is
 * reachable but broken. Neither is cacheable, and neither may reach the page as
 * a rejection. Everything is therefore wrapped in `try/catch` and the network
 * response is returned verbatim for non-GET, non-navigation calls — the SW
 * stops lying about it.
 */
const VERSION = 'v3'
const STATIC_CACHE = `static-${VERSION}`
const RUNTIME_CACHE = `runtime-${VERSION}`

const OFFLINE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><style>body{font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;background:#f5f7f7;color:#1b2227;text-align:center;padding:24px}h1{font-size:1.25rem}</style></head><body><main><h1>You are offline</h1><p>Please check your connection and try again.</p></main></body></html>`

/**
 * A request the SW could not answer resolved to a *failed* fetch rather than a
 * rejected promise — the same thing the browser does with no SW installed.
 * Rejecting here would reproduce the bug this file exists to fix.
 */
const OFFLINE_RESPONSE = () => Response.error()

/**
 * True only for a transport-level failure: no network, DNS failure, connection
 * reset, or an aborted request. An HTTP 5xx resolves and is NOT an offline
 * condition — it must reach the caller untouched.
 */
function isNetworkError(err) {
  return err instanceof TypeError || (err != null && err.name === 'AbortError')
}

self.addEventListener('install', () => {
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
        try {
          const cache = await caches.open(STATIC_CACHE)
          const hit = await cache.match(request)
          if (hit) return hit
          const res = await fetch(request)
          // Only 200s are cacheable; an opaque or 5xx response must not become
          // this asset's permanent answer.
          if (res.ok) await cache.put(request, res.clone())
          return res
        } catch {
          // Cache API unavailable (private mode, storage eviction) — go to the
          // network directly rather than failing the request.
          try {
            return await fetch(request)
          } catch {
            return OFFLINE_RESPONSE()
          }
        }
      })(),
    )
    return
  }

  // Images & fonts: stale-while-revalidate
  if (request.destination === 'image' || request.destination === 'font') {
    event.respondWith(
      (async () => {
        let hit
        let cache
        try {
          cache = await caches.open(RUNTIME_CACHE)
          hit = await cache.match(request)
        } catch {
          hit = undefined
        }
        const network = fetch(request)
          .then((res) => {
            if (res.ok && cache) cache.put(request, res.clone())
            return res
          })
          // No cache entry and the network is down: `.catch(() => hit)` would
          // resolve to `undefined`, and `hit || network` then hands `undefined`
          // to `respondWith` — the page's fetch never settles and the browser
          // aborts the handler. Fall back to a failed fetch instead.
          .catch(() => hit || OFFLINE_RESPONSE())
        return hit || (await network)
      })(),
    )
    return
  }

  // Pages & everything else: network-first, offline fallback.
  //
  // Must never `throw`: `respondWith`'s promise is what the page is awaiting,
  // so a rejection here is an `Uncaught (in promise)` blamed on /sw.js.
  //
  // Sub-resources (Next RSC payloads, route prefetches, XHR) have no offline
  // story — there is nothing to render them with — so on a network error they
  // resolve to a failed fetch and the component's own error path runs, exactly
  // as it would with no SW installed. Only navigations get real HTML.
  event.respondWith(
    (async () => {
      try {
        return await fetch(request)
      } catch (err) {
        if (request.mode === 'navigate') {
          try {
            const hit = await caches.match(request)
            if (hit) return hit
          } catch {
            /* cache unavailable — fall through to the static page */
          }
          return new Response(OFFLINE_HTML, {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
        }
        if (isNetworkError(err)) {
          try {
            const hit = await caches.match(request)
            if (hit) return hit
          } catch {
            /* cache unavailable */
          }
        }
        return OFFLINE_RESPONSE()
      }
    })(),
  )
})
