import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'

let payload: Payload

describe('Properties RBAC', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('public user should only read published properties', async () => {
    const uniqueId = Date.now()
    
    // We need some master data to create a property
    const type = await payload.create({ collection: 'property-types', data: { name: `Test Type ${uniqueId}`, slug: `test-type-${uniqueId}` } })
    const location = await payload.create({ collection: 'locations', data: { name: `Test Loc ${uniqueId}`, slug: `test-loc-${uniqueId}`, type: 'area' } as any })

    await payload.create({
      collection: 'properties',
      data: { title: 'Published Prop', slug: `pub-prop-${uniqueId}`, status: 'published', price: 100, propertyType: type.id, location: location.id } as any,
    })
    await payload.create({
      collection: 'properties',
      data: { title: 'Draft Prop', slug: `draft-prop-${uniqueId}`, status: 'draft', price: 200, propertyType: type.id, location: location.id } as any,
    })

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
