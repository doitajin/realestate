/* Harness for `public/sw.js` unit tests.
 *
 * `sw.js` is plain script source that calls `self.addEventListener` at the top
 * level, so it cannot be `import`ed as a module. This worker shims a
 * ServiceWorkerGlobalScope around it, drives one fetch event, and posts back
 * what the page's `fetch()` would have seen.
 *
 * CommonJS on purpose: it runs via `new Worker(path)` with `.cjs`, which keeps
 * `require('node:worker_threads')` legal.
 */
const { parentPort, workerData } = require('node:worker_threads')

// --- ServiceWorkerGlobalScope shim -----------------------------------------
const listeners = {}
globalThis.self = globalThis
globalThis.self.location = { origin: 'https://site.test' }
globalThis.self.addEventListener = (type, fn) => {
  listeners[type] = fn
}
globalThis.self.clients = { claim: async () => {} }
globalThis.skipWaiting = () => {}

// Evaluate the real service worker source in this scope.
new Function(workerData.swSource)()

// --- caches shim -----------------------------------------------------------
function makeCache() {
  return {
    async match() {
      const hit = workerData.case.cacheHit
      if (!hit) return undefined
      return new Response(hit.body, {
        status: hit.status,
        headers: { 'Content-Type': 'text/plain' },
      })
    },
    async put() {},
  }
}

if (workerData.case.withCache === false) {
  // Private mode / storage eviction: every Cache API entry point throws.
  const unavailable = () => {
    throw new Error('Cache API unavailable')
  }
  globalThis.caches = {
    get open() {
      return unavailable
    },
    get match() {
      return unavailable
    },
    keys: async () => [],
    delete: async () => true,
  }
} else {
  globalThis.caches = {
    open: async () => makeCache(),
    match: async () => makeCache().match(),
    keys: async () => [],
    delete: async () => true,
  }
}

// --- network shim ----------------------------------------------------------
globalThis.fetch = async () => {
  const mode = workerData.case.network
  if (mode === 'reject') throw new TypeError('Failed to fetch')
  if (mode === 'status503') {
    return new Response('upstream exploded', {
      status: 503,
      headers: { 'Content-Type': 'text/plain' },
    })
  }
  return new Response('ok', { status: 200, headers: { 'Content-Type': 'text/plain' } })
}

// --- drive one fetch event -------------------------------------------------
async function main() {
  const handler = listeners.fetch
  if (!handler) return { handled: false }

  const request = {
    method: 'GET',
    url: workerData.case.url,
    mode: workerData.case.mode || 'cors',
    destination: workerData.case.destination || '',
  }

  let handled = false
  // `undefined` means "the branch returned nothing"; `undefined` from
  // `respondWith(undefined)` is only visible on the next microtask, which is
  // exactly the browser-side failure ("did not respond with a Response").
  let raw
  let returned = false
  let settled
  const responsePromise = new Promise((resolve) => {
    settled = resolve
  })

  handler({
    request,
    respondWith(p) {
      handled = true
      raw = p
      returned = true
      Promise.resolve(p).then(
        (res) => settled({ kind: 'response', res }),
        (err) => settled({ kind: 'error', err }),
      )
    },
  })

  if (!handled) return { handled: false }

  // Give an already-resolved internal promise a turn to land, then detect the
  // "no value at all" case before the race can leak `undefined`.
  await new Promise((resolve) => setTimeout(resolve, 0))
  if (returned && raw === undefined) {
    return { handled, outcome: { kind: 'error', errorName: 'NoResponse' } }
  }

  // A branch that never settles is the other half of this bug class: the page
  // hangs, then the browser aborts with "did not respond with a Response".
  const timeout = new Promise((resolve) =>
    setTimeout(() => resolve({ kind: 'hang' }), 300),
  )
  const outcome = await Promise.race([responsePromise, timeout])

  if (outcome.kind === 'hang' || outcome.res === undefined) {
    return {
      handled,
      outcome: {
        kind: 'error',
        errorName: outcome.kind === 'hang' ? 'NeverSettled' : 'NoResponse',
      },
    }
  }

  if (outcome.kind === 'error') {
    // The page's fetch() rejects with whatever respondWith's promise rejected with.
    return {
      handled,
      outcome: {
        kind: 'error',
        errorName: outcome.err && outcome.err.name,
        errorMessage: outcome.err && outcome.err.message,
      },
    }
  }

  // `Response.error()` is deliberately unreadable, so `res.text()` throws. That
  // is a legitimate settle: a failed fetch, not a rejected promise.
  const res = outcome.res
  let body = ''
  try {
    body = await res.text()
  } catch {
    /* a network-error response has no readable body */
  }

  return {
    handled,
    outcome: {
      kind: 'response',
      status: res.status,
      contentType: res.headers.get('Content-Type'),
      body,
    },
  }
}

main().then(
  (result) => parentPort.postMessage(result),
  (err) =>
    parentPort.postMessage({
      handled: false,
      recordedError: String((err && err.stack) || err),
    }),
)
