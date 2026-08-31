/**
 * Cached reader for the active storage config, resolved from the `site-settings`
 * global. The cloud-storage adapter resolves the provider per request, but we
 * cache it (short TTL) so we don't hit the DB on every upload. Call
 * `invalidateStorageConfig()` from a `site-settings` afterChange hook so provider
 * switches take effect without a server restart.
 *
 * See PHASED_PLAN_S3_STORAGE.md (Phase 2).
 */

import { getPayload } from 'payload'
import config from '@/payload.config'
import { resolveStorageConfig, type ResolvedStorageConfig, type StorageConfigInput } from '@/lib/storageProviders'

const CACHE_TTL_MS = 30_000

let cached: { value: ResolvedStorageConfig | null; at: number } | null = null
let inflight: Promise<ResolvedStorageConfig | null> | null = null

/** Force the next read to re-fetch from the DB (call after site-settings change). */
export function invalidateStorageConfig(): void {
  cached = null
  inflight = null
}

function extractStorageInput(settings: any): StorageConfigInput | null {
  return (settings?.storage as StorageConfigInput) ?? null
}

/**
 * Read the active storage config. Returns `null` when no S3 provider is
 * configured (callers fall back to local disk). Safe to call from request
 * context — never throws (returns null on any failure).
 */
export async function getActiveStorageConfig(): Promise<ResolvedStorageConfig | null> {
  const now = Date.now()
  if (cached && now - cached.at < CACHE_TTL_MS) {
    return cached.value
  }
  if (inflight) {
    return inflight
  }
  inflight = (async () => {
    try {
      const payload = await getPayload({ config: (await config) as any })
      // IMPORTANT: use the raw DB read (db.findGlobal), NOT payload.findGlobal.
      // The full findGlobal runs afterRead, which re-resolves upload-field URLs
      // through the storage adapter -> getActiveStorageConfig -> findGlobal again,
      // and the `inflight` guard turns that into a circular await (deadlock that
      // hangs every page ~30s–5min). The raw read skips afterRead and breaks the
      // recursion while still returning the stored `storage` config.
      const settings = await payload.db.findGlobal({ slug: 'site-settings' }).catch(() => null)
      const resolved = resolveStorageConfig(extractStorageInput(settings))
      cached = { value: resolved, at: Date.now() }
      return resolved
    } catch {
      cached = { value: null, at: Date.now() }
      return null
    } finally {
      inflight = null
    }
  })()
  return inflight
}
