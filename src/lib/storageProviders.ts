/**
 * S3 provider presets + resolver for admin-configurable storage.
 *
 * The `storage` group on the `site-settings` global stores the chosen provider
 * and its credentials. This module maps a provider preset to its default S3
 * endpoint + path-style, and resolves the final connection config. When no
 * provider (or an incomplete one) is configured it returns `null` — callers
 * treat `null` as "use local disk" (the project's default behaviour).
 *
 * See PHASED_PLAN_S3_STORAGE.md for the full design.
 */

export type StorageProviderValue =
  | ''
  | 'aws'
  | 'cloudflare-r2'
  | 'digitalocean'
  | 'wasabi'
  | 'backblaze-b2'
  | 'linode'
  | 'minio'
  | 'custom'

export type StorageAcl = 'public-read' | 'private'

export interface StorageConfigInput {
  provider?: StorageProviderValue
  bucket?: string | null
  region?: string | null
  endpoint?: string | null
  accessKeyId?: string | null
  secretAccessKey?: string | null
  forcePathStyle?: boolean | null
  publicBaseUrl?: string | null
  acl?: StorageAcl | null
}

export interface ResolvedStorageConfig {
  provider: Exclude<StorageProviderValue, ''>
  bucket: string
  region: string
  endpoint: string | undefined
  accessKeyId: string
  secretAccessKey: string
  forcePathStyle: boolean
  publicBaseUrl: string | undefined
  acl: StorageAcl
}

/** Select-box options for the `storage.provider` field in SiteSettings. */
export const STORAGE_PROVIDER_OPTIONS: Array<{ label: string; value: StorageProviderValue }> = [
  { label: 'Local disk (default)', value: '' },
  { label: 'Amazon S3', value: 'aws' },
  { label: 'Cloudflare R2', value: 'cloudflare-r2' },
  { label: 'DigitalOcean Spaces', value: 'digitalocean' },
  { label: 'Wasabi', value: 'wasabi' },
  { label: 'Backblaze B2 (S3 API)', value: 'backblaze-b2' },
  { label: 'Linode Object Storage', value: 'linode' },
  { label: 'MinIO (self-hosted)', value: 'minio' },
  { label: 'Custom S3-compatible', value: 'custom' },
]

/** Default endpoint per provider preset. `undefined` ⇒ AWS region-based default. */
function defaultEndpointFor(provider: Exclude<StorageProviderValue, ''>): string | undefined {
  switch (provider) {
    case 'cloudflare-r2':
      // Account id must be supplied via the admin endpoint field; we cannot know it.
      return undefined
    case 'digitalocean':
      return undefined // region-based: https://<region>.digitaloceanspaces.com
    case 'wasabi':
      return undefined // region-based: https://<region>.wasabisys.com
    case 'backblaze-b2':
      return undefined // region-based: https://<region>.backblazeb2.com
    case 'linode':
      return undefined // region-based: https://<region>.linodeobjects.com
    case 'aws':
    case 'minio':
    case 'custom':
    default:
      return undefined
  }
}

/**
 * Build the endpoint URL, preferring the admin-entered value and falling back to
 * a region-based preset URL for the providers that support it.
 */
function resolveEndpoint(
  provider: Exclude<StorageProviderValue, ''>,
  region: string,
  adminEndpoint?: string | null,
): string | undefined {
  const trimmed = adminEndpoint?.trim()
  if (trimmed) return trimmed
  const regionTrim = region?.trim()
  switch (provider) {
    case 'digitalocean':
      return regionTrim ? `https://${regionTrim}.digitaloceanspaces.com` : undefined
    case 'wasabi':
      return regionTrim ? `https://${regionTrim}.wasabisys.com` : undefined
    case 'backblaze-b2':
      return regionTrim ? `https://${regionTrim}.backblazeb2.com` : undefined
    case 'linode':
      return regionTrim ? `https://${regionTrim}.linodeobjects.com` : undefined
    case 'cloudflare-r2':
    case 'aws':
    case 'minio':
    case 'custom':
    default:
      return defaultEndpointFor(provider)
  }
}

/**
 * Resolve the raw `storage` group into a connection config, or `null` when storage
 * should fall back to local disk (no provider, or bucket/key incomplete).
 */
export function resolveStorageConfig(input?: StorageConfigInput | null): ResolvedStorageConfig | null {
  if (!input) return null
  const provider = (input.provider ?? '') as StorageProviderValue
  if (!provider) return null

  const bucket = input.bucket?.trim()
  const accessKeyId = input.accessKeyId?.trim()
  const secretAccessKey = input.secretAccessKey?.trim()
  if (!bucket || !accessKeyId || !secretAccessKey) return null

  const region = input.region?.trim() || 'us-east-1'
  // AWS standard uses virtual-hosted style; S3-compatible providers use path style.
  const forcePathStyle =
    typeof input.forcePathStyle === 'boolean'
      ? input.forcePathStyle
      : provider !== 'aws'

  return {
    provider,
    bucket,
    region,
    endpoint: resolveEndpoint(provider, region, input.endpoint),
    accessKeyId,
    secretAccessKey,
    forcePathStyle,
    publicBaseUrl: input.publicBaseUrl?.trim() || undefined,
    acl: input.acl === 'private' ? 'private' : 'public-read',
  }
}
