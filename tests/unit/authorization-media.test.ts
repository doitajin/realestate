import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mediaRead } from '../../src/access'
import { Media } from '../../src/collections/Media'
import { combineQueries } from '../../node_modules/payload/dist/database/combineQueries.js'

const state = vi.hoisted(() => ({ find: vi.fn(), user: null as any }))
vi.mock('payload', () => ({ getPayload: async () => ({ find: state.find }) }))
vi.mock('@/payload.config', () => ({ default: {} }))
vi.mock('@/lib/auth', () => ({ authenticate: async () => ({ user: state.user }) }))
import { GET } from '../../src/app/media/[...path]/route'

const property = (documents: any[], extra = {}) => ({
  status: 'published', visibility: 'public', propertyDocuments: documents, ...extra,
})
const document = (id: number, accessLevel: string) => ({ file: id, accessLevel })

describe('media collection and legacy download authorization', () => {
  beforeEach(() => { vi.clearAllMocks(); state.user = null })

  it('anonymous listing excludes restricted originals and thus every size belonging to them', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [property([document(1, 'public'), document(2, 'agent'), document(3, 'customer')])] })
    const req = { payload: { find }, user: null }
    expect(await mediaRead({ req } as any)).toEqual({ id: { not_in: [2, 3] } })
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: true, depth: 0, pagination: false, req }))
  })

  it('Media REST listing constraints cannot be widened by a caller filter to return sensitive URLs', async () => {
    expect(Media.access?.read).toBe(mediaRead)
    const find = vi.fn().mockResolvedValue({ docs: [property([document(2, 'admin')])] })
    const access = await Media.access!.read!({ req: { payload: { find }, user: null } } as any)
    // Use the same installed query combiner as Payload's REST find operation.
    const where = combineQueries({ or: [{ id: { equals: 1 } }, { id: { equals: 2 } }] }, access)
    expect(where).toEqual({ and: [
      { or: [{ id: { equals: 1 } }, { id: { equals: 2 } }] },
      { id: { not_in: [2] } },
    ] })
    const records = [
      { id: 1, url: '/api/media/file/public.jpg', sizes: { card: { url: '/api/media/file/public-card.jpg' } } },
      { id: 2, url: '/api/media/file/SECRET.jpg', sizes: { card: { url: '/api/media/file/SECRET-card.jpg' } } },
    ]
    // In-memory persistence fixture, never a database-backed REST request.
    const excluded = (where.and![1] as any).id.not_in as number[]
    const response = { docs: records.filter((record) => !excluded.includes(record.id)) }
    expect(response.docs).toHaveLength(1)
    expect(JSON.stringify(response)).not.toContain('SECRET')
    const uploader = Media.fields.find((field) => 'name' in field && field.name === 'uploadedBy')
    expect(uploader && 'access' in uploader && await uploader.access!.read!({ req: { user: null } } as any)).toBe(false)
  })

  it('uses the strictest reference, including a private property hidden from public queries', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [
      property([document(1, 'public')]),
      property([document(1, 'public')], { visibility: 'private' }),
      property([document(2, 'admin')]),
    ] })
    expect(await mediaRead({ req: { payload: { find }, user: { id: 8, role: 'agent' } } } as any))
      .toEqual({ and: [{ uploadedBy: { equals: 8 } }, { id: { not_in: [1, 2] } }] })
  })

  it('allows sufficient roles but still requires an existing Media record', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [property([document(2, 'customer')])] })
    expect(await mediaRead({ req: { payload: { find }, user: { role: 'customer' } } } as any))
      .toEqual({ id: { exists: true } })
  })

  it('does not grant an uploader a higher document classification', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [property([document(2, 'super_admin')])] })
    expect(await mediaRead({ req: { payload: { find }, user: { role: 'admin' } } } as any))
      .toEqual({ id: { not_in: [2] } })
  })

  it('denies when the policy lookup fails', async () => {
    const find = vi.fn().mockRejectedValue(new Error('unavailable'))
    await expect(mediaRead({ req: { payload: { find }, user: null } } as any)).rejects.toThrow('unavailable')
  })

  it('never serves denied or unregistered files from the filesystem', async () => {
    state.find.mockResolvedValue({ docs: [] })
    const response = await GET(new Request('https://example.com/media/legal.pdf'), { params: Promise.resolve({ path: ['legal.pdf'] }) })
    expect(response.status).toBe(404)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(state.find).toHaveBeenCalledWith(expect.objectContaining({ collection: 'media', overrideAccess: false, user: null, depth: 0 }))
  })

  it('redirects accessible legacy URLs using only the stored prefix and disables caching', async () => {
    state.find.mockResolvedValue({ docs: [{ id: 2, prefix: 'media' }] })
    const response = await GET(new Request('https://example.com/media/untrusted/photo.jpg'), { params: Promise.resolve({ path: ['untrusted', 'photo.jpg'] }) })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('/api/media/file/photo.jpg?prefix=media')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })

  it('rejects traversal before querying Payload', async () => {
    const response = await GET(new Request('https://example.com/media/file'), { params: Promise.resolve({ path: ['..', 'legal.pdf'] }) })
    expect(response.status).toBe(404)
    expect(state.find).not.toHaveBeenCalled()
  })
})
