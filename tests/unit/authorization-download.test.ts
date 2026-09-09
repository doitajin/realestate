import { describe, expect, it, vi } from 'vitest'
import { checkFileAccess } from '../../node_modules/payload/dist/uploads/checkFileAccess.js'
import { fetchInternalImage } from 'next/dist/server/image-optimizer'
import { mediaRead } from '../../src/access'

const sizes = ['thumbnail', 'card', 'medium', 'large']
const collection = {
  config: {
    slug: 'media',
    access: { read: mediaRead },
    upload: { imageSizes: sizes.map((name) => ({ name })) },
  },
}

function fixture(accessLevel = 'agent') {
  const find = vi.fn().mockResolvedValue({ docs: [{
    status: 'published', visibility: 'public',
    propertyDocuments: [{ accessLevel, file: 7 }],
  }] })
  const findOne = vi.fn().mockImplementation(async ({ where }) => {
    // Mock only persistence. Payload itself builds and applies the access query.
    const restriction = where.and[1]
    return restriction.id.not_in?.includes(7) ? null : { id: 7, prefix: 'media' }
  })
  return { user: null, t: (key: string) => key, payload: { find, db: { findOne } } }
}

describe('Payload file access with anonymous optimizer requests', () => {
  it.each(['deed.jpg', ...sizes.map((size) => `deed-${size}.jpg`)])(
    'denies restricted original or generated size: %s', async (filename) => {
      const req = fixture()
      await expect(checkFileAccess({ collection, filename, prefix: 'media', req } as never))
        .rejects.toMatchObject({ status: 403 })
      expect(req.payload.db.findOne).toHaveBeenCalledWith(expect.objectContaining({
        where: { and: [
          { or: ['filename', ...sizes.map((size) => `sizes.${size}.filename`)]
            .map((field) => ({ [field]: { equals: filename } })) },
          { id: { not_in: [7] } },
          { prefix: { equals: 'media' } },
        ] },
      }))
    },
  )

  it('allows public media only after matching its record and prefix', async () => {
    const req = fixture('public')
    expect(await checkFileAccess({ collection, filename: 'photo.jpg', prefix: 'media', req } as never))
      .toEqual({ id: 7, prefix: 'media' })
    expect(req.payload.db.findOne).toHaveBeenCalled()
  })

  it('filename-only access receives no id and still forces a record lookup without a prefix', async () => {
    const req = fixture('public')
    const read = vi.fn(mediaRead)
    const filenameCollection = { config: { ...collection.config, access: { read } } }
    await checkFileAccess({ collection: filenameCollection, filename: 'photo.jpg', req } as never)
    expect(read).toHaveBeenCalledWith(expect.objectContaining({
      id: undefined, data: { filename: 'photo.jpg' }, isReadingStaticFile: true,
    }))
    expect(req.payload.db.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: { and: [expect.any(Object), { id: { exists: true } }] },
    }))
    req.payload.db.findOne.mockResolvedValueOnce(null)
    await expect(checkFileAccess({ collection: filenameCollection, filename: 'unknown.jpg', req } as never))
      .rejects.toMatchObject({ status: 403 })
  })

  it('public image bytes pass anonymous access into the installed Next optimizer upstream', async () => {
    const req = fixture('public')
    const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64')
    const upstream = await fetchInternalImage(
      '/api/media/file/photo.jpg?prefix=media',
      { method: 'GET', headers: {} } as never,
      {} as never,
      4096,
      async (_imageRequest, imageResponse) => {
        await checkFileAccess({ collection, filename: 'photo.jpg', prefix: 'media', req } as never)
        imageResponse.statusCode = 200
        imageResponse.setHeader('Content-Type', 'image/png')
        imageResponse.setHeader('Cache-Control', 'private, no-store')
        imageResponse.end(image)
      },
    )
    expect(upstream.buffer).toEqual(image)
    expect(upstream.contentType).toBe('image/png')
    expect(upstream.cacheControl).toBe('private, no-store')
  })

  it('the installed Next optimizer does not forward viewer credentials to Media', async () => {
    const req = fixture('customer')
    const upstream = await fetchInternalImage(
      '/api/media/file/deed.jpg?prefix=media',
      { method: 'GET', headers: { cookie: 'payload-token=viewer-session', authorization: 'Bearer viewer-session' } } as never,
      {} as never,
      1024,
      async (imageRequest, imageResponse) => {
        expect(imageRequest.headers.cookie).toBeUndefined()
        expect(imageRequest.headers.authorization).toBeUndefined()
        await expect(checkFileAccess({ collection, filename: 'deed.jpg', prefix: 'media', req } as never))
          .rejects.toMatchObject({ status: 403 })
        imageResponse.statusCode = 403
        imageResponse.setHeader('Content-Type', 'text/plain')
        imageResponse.end('Forbidden')
      },
    )
    // No private image bytes reach the optimizer, even for a logged-in caller.
    expect(upstream.buffer.toString()).toBe('Forbidden')
    expect(upstream.contentType).toBe('text/plain')
  })
})
