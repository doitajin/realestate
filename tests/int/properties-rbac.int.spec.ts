import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
const createdIds: Record<string, string[]> = {}

describe('Properties RBAC', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  afterAll(async () => {
    const order = ['favorites', 'enquiries', 'viewing-requests', 'properties', 'locations', 'property-types']
    for (const collection of order) {
      const ids = createdIds[collection] ?? []
      for (const id of ids) {
        await (payload.delete as any)({ collection, id, overrideAccess: true }).catch(() => undefined)
      }
    }
  })

  it('public user should only read published properties', async () => {
    const uniqueId = Date.now()
    
    // We need some master data to create a property
    const type = await payload.create({ collection: 'property-types', data: { name: `Test Type ${uniqueId}`, slug: `test-type-${uniqueId}` } })
    const location = await payload.create({ collection: 'locations', data: { name: `Test Loc ${uniqueId}`, slug: `test-loc-${uniqueId}`, type: 'area' } as any })
    createdIds['property-types'] = [...(createdIds['property-types'] ?? []), String(type.id)]
    createdIds['locations'] = [...(createdIds['locations'] ?? []), String(location.id)]

    const published = await payload.create({
      collection: 'properties',
      data: { title: 'Published Prop', slug: `pub-prop-${uniqueId}`, status: 'published', price: 100, propertyType: type.id, location: location.id } as any,
    })
    const draft = await payload.create({
      collection: 'properties',
      data: { title: 'Draft Prop', slug: `draft-prop-${uniqueId}`, status: 'draft', price: 200, propertyType: type.id, location: location.id } as any,
    })
    createdIds['properties'] = [...(createdIds['properties'] ?? []), String(published.id), String(draft.id)]

    // 2. Fetch as unauthenticated
    const results = await payload.find({
      collection: 'properties',
      overrideAccess: false,
      req: { user: undefined } as any, // Simulate unauthenticated
    })

    // 3. Assert
    const docTitles = results.docs.map(d => d.title)
    expect(docTitles).toContain('Published Prop')
    expect(docTitles).not.toContain('Draft Prop')
  })
})
