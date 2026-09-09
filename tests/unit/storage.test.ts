import { afterEach, describe, expect, it, vi } from 'vitest'
import { getServerUrl } from '@/lib/serverUrl'

const { config, send } = vi.hoisted(() => ({ config: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/storageConfig', () => ({ getActiveStorageConfig: config }))
vi.mock('@/storage/s3Client', () => ({ getS3Client: () => ({ send }) }))

import { buildMediaUrl, multiProviderS3Adapter } from '@/storage/multiProviderS3Adapter'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('controlled media URLs', () => {
  it('never grants public object ACLs during upload', async () => {
    config.mockResolvedValue({ acl: 'public-read', bucket: 'bucket' })
    send.mockResolvedValue({})
    const adapter = multiProviderS3Adapter({ collection: {} } as never)
    await adapter.handleUpload({
      data: { prefix: 'media' },
      file: { buffer: Buffer.from('private'), filename: 'deed.pdf', mimeType: 'application/pdf' },
      req: { payload: { logger: {} } },
    } as never)
    expect(send.mock.calls[0][0].input).not.toHaveProperty('ACL')
  })

  it('keeps local, private, and CMS-configured cloud URLs on the same origin', async () => {
    for (const storage of [
      null,
      { acl: 'private' },
      { publicBaseUrl: 'https://cdn.example.com' },
    ]) {
      config.mockResolvedValue(storage)
      expect(await buildMediaUrl('floor plan.pdf', 'media')).toBe(
        '/api/media/file/floor%20plan.pdf?prefix=media',
      )
    }
    expect(config).not.toHaveBeenCalled()
  })

  it('serves private bucket bytes without redirecting to an external URL', async () => {
    config.mockResolvedValue({ acl: 'private', bucket: 'private-bucket' })
    send.mockResolvedValue({
      ContentType: 'application/pdf',
      Body: { transformToByteArray: async () => new Uint8Array([1, 2, 3]) },
    })
    const adapter = multiProviderS3Adapter({ collection: {} } as never)
    const response = await adapter.staticHandler(
      {} as never,
      { params: { filename: 'plan.pdf', prefix: 'media' } } as never,
    )
    expect(response?.status).toBe(200)
    expect(response?.headers.get('Location')).toBeNull()
    expect(response?.headers.get('Cache-Control')).toBe('private, no-store')
  })

  it('rejects path traversal before looking up storage', async () => {
    const adapter = multiProviderS3Adapter({ collection: {} } as never)
    const response = await adapter.staticHandler(
      {} as never,
      { params: { filename: '../secret', prefix: 'media' } } as never,
    )
    expect(response?.status).toBe(404)
    expect(config).not.toHaveBeenCalled()
  })

  it.each([
    ['bytes=1-2', 206, 'bytes 1-2/4', [2, 3]],
    ['bytes=-2', 206, 'bytes 2-3/4', [3, 4]],
    ['bytes=2-99', 206, 'bytes 2-3/4', [3, 4]],
    ['bytes=4-', 416, 'bytes */4', []],
    ['bytes=-0', 416, 'bytes */4', []],
    ['bytes=-', 416, 'bytes */4', []],
  ])('preserves media range requests: %s', async (range, status, contentRange, body) => {
    config.mockResolvedValue({ acl: 'private', bucket: 'private-bucket' })
    send.mockResolvedValue({
      Body: { transformToByteArray: async () => new Uint8Array([1, 2, 3, 4]) },
    })
    const adapter = multiProviderS3Adapter({ collection: {} } as never)
    const response = await adapter.staticHandler(
      { headers: new Headers({ range }) } as never,
      { params: { filename: 'video.mp4', prefix: 'media' } } as never,
    )
    expect(response.status).toBe(status)
    expect(response.headers.get('Content-Range')).toBe(contentRange)
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual(body)
  })
})

describe('runtime server URL', () => {
  it('reads runtime overrides and preserves the existing environment fallback', () => {
    vi.stubEnv('SERVER_URL', '')
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://existing.example.com')
    expect(getServerUrl()).toBe('https://existing.example.com')
    vi.stubEnv('SERVER_URL', 'https://production.example.com/')
    expect(getServerUrl()).toBe('https://production.example.com')
    vi.stubEnv('SERVER_URL', 'https://second.example.com')
    expect(getServerUrl()).toBe('https://second.example.com')
  })

  it('rejects credentials and non-web schemes', () => {
    vi.stubEnv('SERVER_URL', 'https://user:password@example.com')
    expect(getServerUrl).toThrow()
    vi.stubEnv('SERVER_URL', 'file:///tmp')
    expect(getServerUrl).toThrow()
  })
})
