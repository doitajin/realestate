import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ find: vi.fn(), user: null as any }))
vi.mock('payload', () => ({ getPayload: async () => ({ find: state.find }) }))
vi.mock('@/payload.config', () => ({ default: {} }))
vi.mock('@/lib/auth', () => ({ authenticate: async () => ({ user: state.user }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'en' }))
vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('NOT_FOUND') } }))
vi.mock('@/lib/format', () => ({ loadCurrencyConfig: async () => ({}) }))
vi.mock('@/lib/map/settings', () => ({ getMapSettings: async () => ({}) }))
vi.mock('@/lib/siteSettings', () => ({
  buildPageMetadata: async (input: any) => input,
  extractEntitySeo: (property: any) => property.meta ?? {},
}))
vi.mock('@/components/property/PropertyDetail', () => ({ PropertyDetail: () => null }))
import Page, { generateMetadata } from '../../src/app/(frontend)/[locale]/properties/[slug]/page'

const params = { params: Promise.resolve({ slug: 'private-villa' }) }
describe('public listing and metadata authorization', () => {
  beforeEach(() => { vi.clearAllMocks(); state.user = null })

  it('both entry points require published public records with access enabled', async () => {
    state.find.mockImplementation(async (options: any) => {
      expect(options.overrideAccess).toBe(false)
      expect(options.user).toBeUndefined()
      expect(options.where.and).toEqual([
        { slug: { equals: 'private-villa' } },
        { status: { equals: 'published' } },
        { visibility: { equals: 'public' } },
      ])
      return { docs: [] }
    })
    expect(await generateMetadata(params)).toMatchObject({ title: 'Property not found' })
    await expect(Page(params)).rejects.toThrow('NOT_FOUND')
    expect(state.find).toHaveBeenCalledTimes(2)
  })

  it('staff do not get a privileged property lookup or raw private props', async () => {
    state.user = { id: 7, role: 'admin' }
    state.find.mockResolvedValue({ docs: [{ id: 2, title: 'Villa', internalNotes: 'SECRET', ownerId: { email: 'SECRET' } }] })
    const page = await Page(params)
    expect(state.find).toHaveBeenCalledWith(expect.objectContaining({ collection: 'properties', overrideAccess: false }))
    expect(state.find.mock.calls[0][0].user).toBeUndefined()
    expect(JSON.stringify(page.props.property)).not.toContain('SECRET')
  })

  it('loads permitted customer document files through Media access, not a privileged property lookup', async () => {
    state.user = { id: 7, role: 'customer' }
    state.find.mockImplementation(async (options: any) => options.collection === 'properties'
      ? { docs: [{ id: 2, title: 'Villa', propertyDocuments: [
        { id: 'a', accessLevel: 'customer', file: 10 },
        { id: 'b', accessLevel: 'admin', file: 11 },
      ] }] }
      : { docs: [{ id: 10, url: '/api/media/file/customer.pdf', uploadedBy: { email: 'SECRET' } }] })
    const page = await Page(params)
    expect(state.find).toHaveBeenCalledWith(expect.objectContaining({ collection: 'media', where: { id: { in: [10] } }, user: state.user, overrideAccess: false }))
    expect(page.props.property.propertyDocuments).toHaveLength(1)
    expect(page.props.property.propertyDocuments[0].file.url).toBe('/api/media/file/customer.pdf')
    expect(JSON.stringify(page.props.property)).not.toContain('SECRET')
  })
})
