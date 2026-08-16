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
    // 1. Create a published and a draft property (using admin access)
    // Note: Assuming we have a way to perform admin actions. 
    // In a real test, we might use a seed user or direct DB injection, 
    // but for now, payload.create is authenticated by default as admin in some setups,
    // let's assume it works for setup.
    
    // We need some master data to create a property
    const type = await payload.create({ collection: 'property-types', data: { name: 'Test Type', slug: 'test-type' } })
    const location = await payload.create({ collection: 'locations', data: { name: 'Test Loc', type: 'area' } })

    await payload.create({
      collection: 'properties',
      data: { title: 'Published Prop', slug: 'pub-prop', status: 'published', price: 100, propertyType: type.id, location: location.id },
    })
    await payload.create({
      collection: 'properties',
      data: { title: 'Draft Prop', slug: 'draft-prop', status: 'draft', price: 200, propertyType: type.id, location: location.id },
    })

    // 2. Fetch as unauthenticated
    const results = await payload.find({
      collection: 'properties',
      overrideAccess: false,
      req: { user: undefined } as any, // Simulate unauthenticated
    })

    // 3. Assert
    expect(results.docs.length).toBe(1)
    expect(results.docs[0].title).toBe('Published Prop')
  })
})
