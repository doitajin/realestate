import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * `unstable_cache` persists whatever its callback returns — including a value
 * produced by `catch { return null }`. That is how a transient DB error becomes
 * a *cached* "this page does not exist": a live, indexed URL answers not-found
 * for the whole TTL, and because the lie is cached the logs go quiet the moment
 * it lands.
 *
 * These pin the invariant that fixes it:
 *   - the four **detail** lookups propagate a failure (a fallback there would be
 *     indistinguishable from "no such document", and `[slug]/page.tsx` turns
 *     that into `notFound()`);
 *   - the **list/count** wrappers still degrade to an empty value, but outside
 *     the cache, so the next request retries;
 *   - a **genuine** miss is still cached — the fix must not disable caching.
 *
 * The `next/cache` stub below is a real (if tiny) cache keyed on the cache keys,
 * so "was this stored?" is observable. A pass-through stub would make the whole
 * file vacuous.
 */
const mocks = vi.hoisted(() => ({
  cacheStore: new Map<string, unknown>(),
  getPayload: vi.fn(),
  searchProperties: vi.fn(),
}))

vi.mock('next/cache', () => ({
  unstable_cache: (fn: () => Promise<unknown>, keys: string[]) => async () => {
    const key = keys.join('|')
    if (mocks.cacheStore.has(key)) return mocks.cacheStore.get(key)
    // Deliberately no try/catch: a rejection must leave the cache untouched,
    // exactly as Next's real implementation does.
    const value = await fn()
    mocks.cacheStore.set(key, value)
    return value
  },
}))

vi.mock('payload', () => ({ getPayload: mocks.getPayload }))
vi.mock('@/payload.config', () => ({ default: {} }))
vi.mock('@/services/property.service', () => ({
  searchProperties: mocks.searchProperties,
  getSearchFilterData: vi.fn(),
}))

const { cachedPropertyDetail, cachedPublishedCount, cachedProjectsList } = await import(
  '@/lib/cachedQueries'
)

beforeEach(() => {
  mocks.cacheStore.clear()
  mocks.getPayload.mockReset()
  mocks.searchProperties.mockReset()
})

describe('detail lookups: a failure must not become "not found"', () => {
  it('propagates the error instead of returning null', async () => {
    mocks.getPayload.mockRejectedValue(new Error('db down'))
    await expect(cachedPropertyDetail('villa', 'en')).rejects.toThrow('db down')
  })

  it('does not store the failure, so the next request retries', async () => {
    // The bug in one assertion: if the rejection were swallowed into `null` and
    // stored, this second call would return that cached null forever.
    mocks.getPayload.mockRejectedValueOnce(new Error('db down'))
    await expect(cachedPropertyDetail('villa', 'en')).rejects.toThrow('db down')

    mocks.getPayload.mockResolvedValue({ find: async () => ({ docs: [] }) })
    await expect(cachedPropertyDetail('villa', 'en')).resolves.toBeNull()
  })

  it('still caches a genuine miss — the fix must not disable caching', async () => {
    const find = vi.fn(async () => ({ docs: [] }))
    mocks.getPayload.mockResolvedValue({ find })

    await expect(cachedPropertyDetail('gone', 'en')).resolves.toBeNull()
    await expect(cachedPropertyDetail('gone', 'en')).resolves.toBeNull()

    // Second call served from cache, so the query ran once.
    expect(find).toHaveBeenCalledTimes(1)
  })

  it('does not let one slug’s failure poison another slug’s cache entry', async () => {
    mocks.getPayload.mockRejectedValueOnce(new Error('db down'))
    await expect(cachedPropertyDetail('villa', 'en')).rejects.toThrow()

    mocks.getPayload.mockResolvedValue({ find: async () => ({ docs: [] }) })
    await expect(cachedPropertyDetail('apartment', 'en')).resolves.toBeNull()
  })
})

describe('list/count wrappers: degrade, but do not cache the degradation', () => {
  it('returns the fallback on failure', async () => {
    mocks.getPayload.mockRejectedValue(new Error('db down'))
    await expect(cachedPublishedCount()).resolves.toBe(0)
  })

  it('retries rather than serving the fallback for the whole TTL', async () => {
    mocks.getPayload.mockRejectedValueOnce(new Error('db down'))
    await expect(cachedPublishedCount()).resolves.toBe(0)

    mocks.getPayload.mockResolvedValue({ count: async () => ({ totalDocs: 7 }) })
    await expect(cachedPublishedCount()).resolves.toBe(7)
  })

  it('still caches a successful empty result', async () => {
    const find = vi.fn(async () => ({ docs: [], totalPages: 0, page: 1, totalDocs: 0 }))
    mocks.getPayload.mockResolvedValue({ find })

    await cachedProjectsList('en', 1)
    await cachedProjectsList('en', 1)
    expect(find).toHaveBeenCalledTimes(1)
  })

  it('keys the cache per page, so page 1 does not answer for page 2', async () => {
    const find = vi.fn(async (args: { page: number }) => ({
      docs: [],
      totalPages: 3,
      page: args.page,
      totalDocs: 30,
    }))
    mocks.getPayload.mockResolvedValue({ find })

    await cachedProjectsList('en', 1)
    await cachedProjectsList('en', 2)
    expect(find).toHaveBeenCalledTimes(2)
  })
})
