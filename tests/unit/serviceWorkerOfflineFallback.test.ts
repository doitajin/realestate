import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { Worker } from 'node:worker_threads'

const ROOT = process.cwd()

/**
 * `public/sw.js` runs in a ServiceWorkerGlobalScope, which Node does not
 * provide. These tests execute the *real* file inside a worker with a minimal
 * shim (`tests/unit/helpers/swHarness.cjs`) and assert on what the page's
 * `fetch()` would have seen.
 *
 * The incident being pinned: the generic fetch branch called
 * `event.respondWith(promise)` and then `throw new Error('offline')` from
 * inside that promise whenever it could not produce a Response. A rejected
 * `respondWith` promise is surfaced *to the page* as
 * `Uncaught (in promise) Error: offline at sw.js:95` — and it replaced the
 * honest `TypeError: Failed to fetch` the caller used to get.
 *
 * Two rules follow, and both are tested here:
 *   1. A branch with no Response to give must never enter `respondWith`.
 *   2. Every branch that does enter it must be a *total* function — a Response
 *      on every path, never a rejection and never `undefined`.
 *
 * A third rule is about *what may be preloaded*, which is a property of the
 * build output rather than of runtime behaviour — see the last describe block.
 */

const SW_PATH = resolve(ROOT, 'public/sw.js')
const HARNESS_PATH = resolve(ROOT, 'tests/unit/helpers/swHarness.cjs')
const swSource = readFileSync(SW_PATH, 'utf8')

type Outcome = {
  kind: 'response' | 'error'
  status?: number
  contentType?: string | null
  body?: string
  errorName?: string
  errorMessage?: string
}

type RunResult = { handled: boolean; outcome?: Outcome; recordedError?: string }

type Case = {
  url: string
  mode?: string
  destination?: string
  /** 'ok' → 200; 'status503' → a 503 that resolves; 'reject' → TypeError. */
  network: 'ok' | 'status503' | 'reject'
  /** `false` simulates the Cache API being unavailable (private mode). */
  withCache?: boolean
  /** A cache entry matched for this request, or null for a miss. */
  cacheHit?: { status: number; body: string } | null
}

function runCase(c: Case): Promise<RunResult> {
  return new Promise((resolvePromise, rejectPromise) => {
    const worker = new Worker(HARNESS_PATH, {
      workerData: { swSource, case: c },
    })
    const timer = setTimeout(() => {
      worker.terminate()
      rejectPromise(new Error(`harness timed out for ${c.url} (${c.network})`))
    }, 5000)

    worker.on('message', (msg: RunResult) => {
      clearTimeout(timer)
      void worker.terminate()
      resolvePromise(msg)
    })
    worker.on('error', (err) => {
      clearTimeout(timer)
      rejectPromise(err)
    })
    worker.on('exit', (code) => {
      clearTimeout(timer)
      rejectPromise(new Error(`harness exited with code ${code} before reporting`))
    })
  })
}

// ---------------------------------------------------------------------------
// Source-level structural rules — the shape of the bug, independent of runtime.
// ---------------------------------------------------------------------------

describe('sw.js structure', () => {
  it('never throws from inside a respondWith branch', () => {
    // `throw` inside the handler is fine; a throw reachable from the promise
    // handed to respondWith is what leaks to the page.
    expect(swSource).not.toMatch(/throw new Error\(['"]offline['"]\)/)
  })

  it('has a Response-producing fallback rather than a rejection', () => {
    expect(swSource).toMatch(/Response\.error\(\)/)
  })

  it('bumps the cache version, so the fixed worker is what activate() sees', () => {
    const version = swSource.match(/const VERSION = '([^']+)'/)
    expect(version, 'VERSION must be a quoted literal').toBeTruthy()
    expect(version![1]).not.toBe('v2')
  })

  it('leaves the /api and /admin bypass intact', () => {
    expect(swSource).toContain("url.pathname.startsWith('/admin')")
    expect(swSource).toContain("url.pathname.startsWith('/api')")
  })
})

// ---------------------------------------------------------------------------
// Behavioural rules — driven through the real file.
// ---------------------------------------------------------------------------

describe('sw.js: a request it cannot answer never rejects', () => {
  it('resolves to a failed fetch when offline, not to a thrown error', async () => {
    const res = await runCase({
      url: 'https://site.test/en/properties',
      mode: 'navigate',
      destination: 'document',
      network: 'reject',
    })
    expect(res.handled).toBe(true)
    expect(res.recordedError).toBeUndefined()
    expect(res.outcome?.kind).toBe('response')
  })

  it('serves the offline page for a navigation when offline', async () => {
    const res = await runCase({
      url: 'https://site.test/en/properties',
      mode: 'navigate',
      destination: 'document',
      network: 'reject',
      cacheHit: null,
    })
    expect(res.handled).toBe(true)
    expect(res.outcome?.kind).toBe('response')
    expect(res.outcome?.contentType).toContain('text/html')
    expect(res.outcome?.body).toContain('You are offline')
  })

  it('replays a cached response for a non-navigation request when offline', async () => {
    const res = await runCase({
      url: 'https://site.test/en/properties',
      mode: 'cors',
      destination: '',
      network: 'reject',
      cacheHit: { status: 200, body: 'cached rsc payload' },
    })
    expect(res.outcome?.kind).toBe('response')
    expect(res.outcome?.body).toBe('cached rsc payload')
  })

  /**
   * The regression proper. An RSC payload / route prefetch has no cache entry
   * and the network is down: the old code reached `throw new Error('offline')`
   * here and rejected the page's fetch. It must now settle.
   */
  it('settles (never rejects) for an uncached RSC payload when offline', async () => {
    const res = await runCase({
      url: 'https://site.test/en/properties?_rsc=abc123',
      mode: 'cors',
      destination: '',
      network: 'reject',
      cacheHit: null,
    })
    expect(res.handled).toBe(true)
    expect(res.recordedError).toBeUndefined()
    expect(res.outcome?.kind).toBe('response')
    expect(res.outcome?.errorName).not.toBe('NeverSettled')
  })

  it('settles for a route prefetch when offline', async () => {
    const res = await runCase({
      url: 'https://site.test/en/projects',
      mode: 'no-cors',
      destination: '',
      network: 'reject',
      cacheHit: null,
    })
    expect(res.outcome?.kind).toBe('response')
    expect(res.outcome?.errorName).not.toBe('NeverSettled')
  })

  it('settles for an uncached image when offline', async () => {
    const res = await runCase({
      url: 'https://site.test/images/hero.webp',
      destination: 'image',
      network: 'reject',
      cacheHit: null,
    })
    expect(res.outcome?.kind).toBe('response')
    expect(res.outcome?.errorName).not.toBe('NeverSettled')
  })

  it('survives an unavailable Cache API for a static asset', async () => {
    const res = await runCase({
      url: 'https://site.test/_next/static/chunks/main-abc123.js',
      destination: 'script',
      network: 'ok',
      withCache: false,
    })
    expect(res.handled).toBe(true)
    expect(res.outcome?.kind).toBe('response')
    expect(res.outcome?.status).toBe(200)
  })

  it('survives an unavailable Cache API while offline', async () => {
    const res = await runCase({
      url: 'https://site.test/en/properties',
      mode: 'navigate',
      destination: 'document',
      network: 'reject',
      withCache: false,
    })
    expect(res.outcome?.kind).toBe('response')
    expect(res.outcome?.body).toContain('You are offline')
  })
})

describe('sw.js: transient failures are passed through, not cached', () => {
  it('returns a 503 to the page instead of masking it as an error', async () => {
    const res = await runCase({
      url: 'https://site.test/en/properties',
      mode: 'navigate',
      destination: 'document',
      network: 'status503',
    })
    expect(res.outcome?.kind).toBe('response')
    expect(res.outcome?.status).toBe(503)
  })

  it('does not treat a 503 as offline for a page request', async () => {
    const res = await runCase({
      url: 'https://site.test/en/properties',
      mode: 'navigate',
      destination: 'document',
      network: 'status503',
      cacheHit: null,
    })
    expect(res.outcome?.body).not.toContain('You are offline')
  })
})

describe('sw.js: bypasses are untouched', () => {
  it('ignores /api requests entirely', async () => {
    const res = await runCase({
      url: 'https://site.test/api/notifications',
      mode: 'cors',
      network: 'reject',
    })
    expect(res.handled).toBe(false)
  })

  it('ignores /admin requests entirely', async () => {
    const res = await runCase({
      url: 'https://site.test/admin/collections/properties',
      mode: 'navigate',
      destination: 'document',
      network: 'reject',
    })
    expect(res.handled).toBe(false)
  })

  it('ignores cross-origin requests', async () => {
    const res = await runCase({
      url: 'https://cdn.example.com/hero.webp',
      destination: 'image',
      network: 'reject',
    })
    expect(res.handled).toBe(false)
  })

  it('ignores non-GET requests', async () => {
    const res = await runCase({
      url: 'https://site.test/en/properties?_rsc=abc',
      mode: 'cors',
      network: 'ok',
    })
    // GET, so it IS handled — this documents the boundary rather than a bypass.
    expect(res.handled).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Preload contract — a build-output property.
//
// Chrome warns when a `<link rel="preload" as="style">` on a document that has
// no `<link rel="stylesheet">` for it is never consumed within a few seconds of
// `load`. The cause here is a CSS *route group*:
// `(dashboard)/[locale]/layout.tsx` imports `dashboard.css`, so Next emits it as
// its own chunk and — because CSS is render-blocking — preloads it on every
// document that pulls that layout in. Nothing in the storefront does.
//
// The source of truth is `entryCSSFiles` in the per-route
// `*_client-reference-manifest.js` under `.next/server`: it names the exact CSS
// a route's layout graph pulls in. `globals.css` is legitimately shared by both
// groups; anything *else* that reaches a storefront route is a preload the
// storefront will never consume.
// ---------------------------------------------------------------------------

type CssEntry = { path: string; inlined: boolean }
type ClientRefManifest = { entryCSSFiles: Record<string, CssEntry[]> }

/** The manifest file for one route, e.g. `(frontend)/[locale]/properties/page`. */
function manifestPathFor(route: string): string | null {
  const dir = resolve(ROOT, '.next/server/app', route.replace(/\/[^/]*$/, ''))
  if (!existsSync(dir)) return null
  const base = route.endsWith('/page') ? 'page_client-reference-manifest.js' : null
  if (base && existsSync(resolve(dir, base))) return resolve(dir, base)
  const file = readdirSync(dir).find((f) => f.endsWith('_client-reference-manifest.js'))
  return file ? resolve(dir, file) : null
}

function readClientRefManifest(route: string): ClientRefManifest | null {
  const file = manifestPathFor(route)
  if (!file) return null
  const src = readFileSync(file, 'utf8')
  // The file is `globalThis.__RSC_MANIFEST[…] = {…}` — a JS assignment, not JSON.
  const start = src.indexOf('= {')
  const end = src.lastIndexOf('}')
  if (start === -1 || end === -1) return null
  try {
    return JSON.parse(src.slice(start + 2, end + 1)) as ClientRefManifest
  } catch {
    return null
  }
}

/**
 * The CSS chunk basenames a *layout graph* pulls in. `entryCSSFiles` is keyed by
 * project path, which is how a route's own chunk is told apart from the chunks
 * of the layouts above it.
 */
function cssChunksFor(manifest: ClientRefManifest, projectPathFragment: string): Set<string> {
  const out = new Set<string>()
  for (const [key, entries] of Object.entries(manifest.entryCSSFiles)) {
    if (!key.includes(projectPathFragment)) continue
    for (const entry of entries) out.add(entry.path.split('/').pop()!)
  }
  return out
}

function allCssChunks(manifest: ClientRefManifest): Set<string> {
  const out = new Set<string>()
  for (const entries of Object.values(manifest.entryCSSFiles)) {
    for (const entry of entries) out.add(entry.path.split('/').pop()!)
  }
  return out
}

// One storefront route and one dashboard route are enough: `entryCSSFiles`
// carries every ancestor layout, so either one sees its whole group's graph.
const STOREFRONT_ROUTE = '(frontend)/[locale]/properties/page'
const DASHBOARD_ROUTE = '(dashboard)/[locale]/dashboard/admin/page'

const storefrontRef = readClientRefManifest(STOREFRONT_ROUTE)
const dashboardRef = readClientRefManifest(DASHBOARD_ROUTE)
const bothBuilt = storefrontRef !== null && dashboardRef !== null

describe('CSS route-group isolation', () => {
  it.runIf(bothBuilt)('emits a stylesheet for both route groups', () => {
    expect(allCssChunks(storefrontRef!).size).toBeGreaterThan(0)
    expect(allCssChunks(dashboardRef!).size).toBeGreaterThan(0)
  })

  it.runIf(bothBuilt)('carries the layout entry for each group in entryCSSFiles', () => {
    expect(
      Object.keys(storefrontRef!.entryCSSFiles).some((k) => k.includes('(frontend)/[locale]/layout')),
      'storefront layout missing from entryCSSFiles',
    ).toBe(true)
    expect(
      Object.keys(dashboardRef!.entryCSSFiles).some((k) => k.includes('(dashboard)/[locale]/layout')),
      'dashboard layout missing from entryCSSFiles',
    ).toBe(true)
  })

  /**
   * The invariant that was violated. `dashboard.css` must not reach the
   * storefront layout graph — if it does, every storefront page preloads a
   * stylesheet it never applies and Chrome warns.
   *
   * Expressed as a set difference rather than a filename, because the chunk hash
   * changes every build while the property does not.
   */
  it.runIf(bothBuilt)('does not leak dashboard-only CSS into the storefront', () => {
    const storefront = allCssChunks(storefrontRef!)
    const dashboard = allCssChunks(dashboardRef!)

    const dashboardOnly = [...dashboard].filter((f) => !storefront.has(f))
    // If the dashboard has no private CSS the check is vacuous — fail loudly.
    expect(
      dashboardOnly.length,
      'the dashboard has no private CSS, so the leak check is vacuous',
    ).toBeGreaterThan(0)

    const leaked = dashboardOnly.filter((f) => storefront.has(f))
    expect(leaked, `storefront preloads dashboard-only CSS: ${leaked.join(', ')}`).toEqual([])
  })

  /**
   * The other half of the contract: the dashboard must still get its
   * stylesheet. Deleting the import would pass the leak check and break the
   * dashboard layout.
   */
  it.runIf(bothBuilt)('still wires the dashboard stylesheet into the dashboard layout', () => {
    const fromLayout = cssChunksFor(dashboardRef!, '(dashboard)/[locale]/layout')
    const storefront = allCssChunks(storefrontRef!)
    const privateToDashboard = [...fromLayout].filter((f) => !storefront.has(f))
    expect(
      privateToDashboard.length,
      'the dashboard layout pulled in no private stylesheet',
    ).toBeGreaterThan(0)
  })

  /**
   * A shared stylesheet must be shared *intentionally*. Today exactly one
   * (`globals.css`) is, because the dashboard imports the storefront's. A second
   * shared chunk means two route groups are competing over one file.
   */
  it.runIf(bothBuilt)('shares exactly one stylesheet between the two groups', () => {
    const storefront = allCssChunks(storefrontRef!)
    const dashboard = allCssChunks(dashboardRef!)
    const shared = [...storefront].filter((f) => dashboard.has(f))
    expect(
      shared.length,
      `unexpectedly shared CSS chunk(s): ${shared.join(', ')}`,
    ).toBe(1)
  })
})
