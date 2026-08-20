/**
 * Memoized S3 client factory. One client per (bucket+endpoint) so we reuse
 * connections (keep-alive) across uploads. Clients are created lazily from a
 * resolved storage config (which comes from the DB at request time).
 *
 * See PHASED_PLAN_S3_STORAGE.md (Phase 3).
 */

import { S3 } from '@aws-sdk/client-s3'
import type { ResolvedStorageConfig } from '@/lib/storageProviders'

const clients = new Map<string, S3>()

function clientKey(cfg: ResolvedStorageConfig): string {
  return `${cfg.bucket}::${cfg.endpoint ?? 'aws'}::${cfg.region}::${cfg.forcePathStyle}`
}

/** Get (or create + cache) an S3 client for the given resolved config. */
export function getS3Client(cfg: ResolvedStorageConfig): S3 {
  const key = clientKey(cfg)
  const existing = clients.get(key)
  if (existing) return existing

  const client = new S3({
    region: cfg.region,
    endpoint: cfg.endpoint,
    forcePathStyle: cfg.forcePathStyle,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  })
  clients.set(key, client)
  return client
}

/** Drop a cached client (e.g. when reconfiguring). Key is derived from config. */
export function resetS3Client(cfg: ResolvedStorageConfig): void {
  clients.delete(clientKey(cfg))
}
