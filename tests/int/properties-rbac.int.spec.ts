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
    const order = ['favorites', 'enquiries', 'viewing-requests', 'properties', 'users', 'locations', 'property-types']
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

  it('agent cannot set admin/internal fields on create', async () => {
    const uniqueId = Date.now()

    const type = await payload.create({ collection: 'property-types', data: { name: `Type ${uniqueId}`, slug: `type-${uniqueId}` } })
    const location = await payload.create({ collection: 'locations', data: { name: `Loc ${uniqueId}`, slug: `loc-${uniqueId}`, type: 'area' } as any })
    createdIds['property-types'] = [...(createdIds['property-types'] ?? []), String(type.id)]
    createdIds['locations'] = [...(createdIds['locations'] ?? []), String(location.id)]

    const agent = await payload.create({
      collection: 'users',
      data: { name: 'Agent A', email: `agent-${uniqueId}@test.com`, password: 'Test1234!', role: 'agent', status: 'active' } as any,
      overrideAccess: true,
    })
    createdIds['users'] = [...(createdIds['users'] ?? []), String(agent.id)]

    const created = await payload.create({
      collection: 'properties',
      data: {
        title: 'Agent Listing',
        slug: 'agent-supplied-slug',
        status: 'published',
        featured: true,
        internalNotes: 'agent secret',
        commissionAmount: 999,
        ownerId: agent.id,
        price: 100,
        propertyType: type.id,
        location: location.id,
      } as any,
      user: agent as any,
      overrideAccess: false,
    })
    createdIds['properties'] = [...(createdIds['properties'] ?? []), String(created.id)]

    // The agent cannot read the internal/admin fields themselves, so verify the
    // stored document (as admin) reflects that agent-supplied values were ignored.
    const stored = await payload.findByID({ collection: 'properties', id: created.id, overrideAccess: true })
    const s = stored as any

    // Admin/workflow fields must default to safe values (never the agent's input)
    expect(s.status).toBe('draft')
    expect(s.featured).toBe(false)
    // Currency is no longer stored per-property; it is resolved globally from
    // Site Settings (Currency tab) at render time, so there is no field to assert here.
    // Internal/staff fields must be empty — agents can't write them
    expect(s.internalNotes).toBeNull()
    expect(s.commissionAmount).toBeNull()
    expect(s.ownerId).toBeNull()
    // Supplied slug is stripped; auto-generated from title instead
    expect(s.slug).not.toBe('agent-supplied-slug')
  })

  it('agent cannot update another agent\'s property status', async () => {
    const uniqueId = Date.now()

    const type = await payload.create({ collection: 'property-types', data: { name: `Type ${uniqueId}`, slug: `type-${uniqueId}` } })
    const location = await payload.create({ collection: 'locations', data: { name: `Loc ${uniqueId}`, slug: `loc-${uniqueId}`, type: 'area' } as any })
    createdIds['property-types'] = [...(createdIds['property-types'] ?? []), String(type.id)]
    createdIds['locations'] = [...(createdIds['locations'] ?? []), String(location.id)]

    const agentA = await payload.create({
      collection: 'users',
      data: { name: 'Agent A', email: `agenta-${uniqueId}@test.com`, password: 'Test1234!', role: 'agent', status: 'active' } as any,
      overrideAccess: true,
    })
    const agentB = await payload.create({
      collection: 'users',
      data: { name: 'Agent B', email: `agentb-${uniqueId}@test.com`, password: 'Test1234!', role: 'agent', status: 'active' } as any,
      overrideAccess: true,
    })
    createdIds['users'] = [...(createdIds['users'] ?? []), String(agentA.id), String(agentB.id)]

    const otherProp = await payload.create({
      collection: 'properties',
      data: { title: 'Agent B Listing', price: 100, propertyType: type.id, location: location.id, assignedAgent: agentB.id } as any,
      overrideAccess: true,
    })
    createdIds['properties'] = [...(createdIds['properties'] ?? []), String(otherProp.id)]

    // Agent A is not the assigned agent, so update must be denied
    await expect(
      payload.update({
        collection: 'properties',
        id: otherProp.id,
        data: { status: 'published' } as any,
        user: agentA as any,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })
})
