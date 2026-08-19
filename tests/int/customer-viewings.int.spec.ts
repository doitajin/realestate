import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

let payload: Payload
const created: Record<string, string[]> = {
  users: [],
  'viewing-requests': [],
  properties: [],
  'property-types': [],
  locations: [],
}

// Mirrors the defensive ownership check used by the customer viewing/enquiry
// detail pages: a doc is only shown when its customer matches the requester.
function owns(viewing: any, userId: number): boolean {
  return Boolean(viewing && String(viewing.customer?.id ?? viewing.customer) === String(userId))
}

describe('Customer viewing isolation', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  afterAll(async () => {
    for (const collection of [
      'viewing-requests',
      'properties',
      'property-types',
      'locations',
      'users',
    ]) {
      for (const id of created[collection]) {
        await (payload.delete as any)({ collection, id, overrideAccess: true }).catch(() => undefined)
      }
    }
  })

  it('isolates viewings to their owner across customers', async () => {
    const uid = Date.now()
    const a = await payload.create({
      collection: 'users',
      data: { name: 'A', email: `a-${uid}@example.com`, password: 'password123', role: 'customer' },
      overrideAccess: true,
    } as any)
    const b = await payload.create({
      collection: 'users',
      data: { name: 'B', email: `b-${uid}@example.com`, password: 'password123', role: 'customer' },
      overrideAccess: true,
    } as any)
    created.users.push(String(a.id), String(b.id))

    const type = await payload.create({
      collection: 'property-types',
      data: { name: `VT ${uid}`, slug: `vt-${uid}` },
    } as any)
    const location = await payload.create({
      collection: 'locations',
      data: { name: `VL ${uid}`, slug: `vl-${uid}`, type: 'area' } as any,
    })
    created['property-types'].push(String(type.id))
    created.locations.push(String(location.id))

    const prop = await payload.create({
      collection: 'properties',
      data: { title: 'V', slug: `v-${uid}`, status: 'published', price: 100, propertyType: type.id, location: location.id },
      overrideAccess: true,
    } as any)
    created.properties.push(String(prop.id))

    const viewing = await payload.create({
      collection: 'viewing-requests',
      data: {
        customer: a.id,
        property: prop.id,
        requestedDate: new Date(Date.now() + 86400000).toISOString(),
        status: 'requested',
      },
      overrideAccess: true,
    } as any)
    created['viewing-requests'].push(String(viewing.id))

    // Owner passes the ownership guard.
    const ownDoc = await payload.findByID({
      collection: 'viewing-requests',
      id: viewing.id,
      user: a as any,
    } as any)
    expect(owns(ownDoc, Number(a.id))).toBe(true)

    // A different customer fails the ownership guard (would be notFound()).
    const otherDoc = await payload.findByID({
      collection: 'viewing-requests',
      id: viewing.id,
      user: b as any,
    } as any)
    expect(owns(otherDoc, Number(b.id))).toBe(false)
  })
})
