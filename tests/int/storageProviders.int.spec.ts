import { describe, it, expect } from 'vitest'
import { resolveStorageConfig, type StorageConfigInput } from '@/lib/storageProviders'

describe('resolveStorageConfig — storage provider resolver', () => {
  it('returns null when no provider selected (local disk fallback)', () => {
    expect(resolveStorageConfig({ provider: '' })).toBeNull()
    expect(resolveStorageConfig(null)).toBeNull()
    expect(resolveStorageConfig(undefined)).toBeNull()
  })

  it('returns null when bucket/key incomplete (local disk fallback)', () => {
    expect(resolveStorageConfig({ provider: 'aws', bucket: 'b', accessKeyId: 'k' } as StorageConfigInput)).toBeNull()
    expect(resolveStorageConfig({ provider: 'aws', bucket: '', accessKeyId: 'k', secretAccessKey: 's' } as StorageConfigInput)).toBeNull()
  })

  it('resolves a complete AWS config with virtual-hosted style (forcePathStyle false)', () => {
    const cfg = resolveStorageConfig({
      provider: 'aws',
      bucket: 'my-bucket',
      region: 'eu-west-1',
      accessKeyId: 'AK',
      secretAccessKey: 'SK',
    })
    expect(cfg).not.toBeNull()
    expect(cfg!.bucket).toBe('my-bucket')
    expect(cfg!.region).toBe('eu-west-1')
    expect(cfg!.forcePathStyle).toBe(false)
    expect(cfg!.endpoint).toBeUndefined()
    expect(cfg!.acl).toBe('public-read')
  })

  it('derives region-based endpoints for S3-compatible providers', () => {
    const do_ = resolveStorageConfig({
      provider: 'digitalocean',
      bucket: 'b',
      region: 'nyc3',
      accessKeyId: 'AK',
      secretAccessKey: 'SK',
    })!
    expect(do_.endpoint).toBe('https://nyc3.digitaloceanspaces.com')
    expect(do_.forcePathStyle).toBe(true)

    const wasabi = resolveStorageConfig({
      provider: 'wasabi',
      bucket: 'b',
      region: 'eu-central-1',
      accessKeyId: 'AK',
      secretAccessKey: 'SK',
    })!
    expect(wasabi.endpoint).toBe('https://eu-central-1.wasabisys.com')
  })

  it('uses admin-entered endpoint when provided (overrides preset)', () => {
    const cfg = resolveStorageConfig({
      provider: 'minio',
      bucket: 'b',
      region: 'us-east-1',
      endpoint: 'https://minio.example.com',
      accessKeyId: 'AK',
      secretAccessKey: 'SK',
    })!
    expect(cfg.endpoint).toBe('https://minio.example.com')
    expect(cfg.forcePathStyle).toBe(true)
  })

  it('honours private ACL', () => {
    const cfg = resolveStorageConfig({
      provider: 'aws',
      bucket: 'b',
      accessKeyId: 'AK',
      secretAccessKey: 'SK',
      acl: 'private',
    })!
    expect(cfg.acl).toBe('private')
  })

  it('defaults region to us-east-1 when blank', () => {
    const cfg = resolveStorageConfig({
      provider: 'cloudflare-r2',
      bucket: 'b',
      accessKeyId: 'AK',
      secretAccessKey: 'SK',
    })!
    expect(cfg.region).toBe('us-east-1')
  })
})
