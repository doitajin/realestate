import { describe, expect, it } from 'vitest'
import { toListingAssistantContext, toPublicProperty, toPublicReview } from '../../src/lib/publicDto'
import { toPrivacyRecord } from '../../src/lib/privacyDto'
import { canReadDocument } from '../../src/lib/documentAccess'

const secretUser = { id: 9, name: 'Agent', email: 'private@example.com', mfaSecret: 'SECRET', sessions: [{ id: 'TOKEN' }] }
const media = { id: 2, url: '/api/media/file/photo.jpg', uploadedBy: secretUser, sizes: { card: { url: '/api/media/file/card.jpg', uploadedBy: secretUser } } }

describe('public serialization boundaries', () => {
  it('preserves gallery, facts, criteria and labels without raw populated data', () => {
    const dto = toPublicProperty({
      id: 1, title: 'Villa', price: 120000, bedrooms: 3, description: 'Public description',
      location: { id: 3, name: 'Muscat', slug: 'muscat', assignedAgent: secretUser },
      propertyType: { name: 'Villa' }, amenities: [{ name: 'Pool', icon: 'pool', secretUser }],
      propertyMedia: [{ media, caption: 'Front', isPrimary: true }],
      floorPlans: [{ file: media, bedrooms: 3, title: 'Ground' }],
      assignedAgent: secretUser, ownerId: secretUser, commissionAmount: 999, internalNotes: 'SECRET',
      propertyDocuments: [
        { id: 'public', accessLevel: 'public', file: media },
        { id: 'private', accessLevel: 'agent', file: { url: '/secret.pdf' } },
      ],
      ratingSummary: { average: 4.5, count: 2, distribution: { 4: 1, 5: 1, secretUser } },
    })
    expect(dto.propertyMedia[0].media?.sizes.card.url).toBe('/api/media/file/card.jpg')
    expect(dto.floorPlans[0].bedrooms).toBe(3)
    expect(dto.amenities[0]).toEqual({ name: 'Pool', icon: 'pool' })
    expect(dto.propertyDocuments).toHaveLength(1)
    expect(dto.ratingSummary.distribution).toEqual({ 4: 1, 5: 1 })
    expect(JSON.stringify(dto)).not.toMatch(/SECRET|TOKEN|private@example|secret.pdf|uploadedBy|commissionAmount|ownerId/)
    const assistant = toListingAssistantContext(dto, 'Villa')
    expect(assistant).toMatchObject({ title: 'Villa', type: 'Villa', location: 'Muscat', amenities: ['Pool'] })
    expect(JSON.stringify(assistant)).not.toMatch(/propertyDocuments|assignedAgent|media/)
  })

  it('reviews expose names but not profile, moderation, voter or interaction records', () => {
    const dto = toPublicReview({
      id: 2, comment: 'A sufficiently useful review', overall: 5, helpfulCount: 4,
      customer: secretUser, responseBy: secretUser, sourceEnquiry: { secretUser },
      sourceViewing: { secretUser }, moderationNote: 'SECRET', helpfulVoters: [9],
      propertyCriteria: { value: 5, location: 4, secretUser },
    })
    expect(dto.customer).toEqual({ name: 'Agent' })
    expect(dto.propertyCriteria).toEqual({ value: 5, location: 4 })
    expect(JSON.stringify(dto)).not.toMatch(/SECRET|TOKEN|email|sourceEnquiry|sourceViewing|helpfulVoters/)
    expect(toPublicReview({ customer: 9 }).customer).toEqual({ name: 'Customer' })
  })

  it('exports owned data with relationship IDs instead of populated private records', () => {
    const dto = toPrivacyRecord('enquiries', {
      id: 4, message: 'My enquiry', property: { id: 3, internalNotes: 'SECRET' },
      assignedAgent: secretUser, internalNotes: 'SECRET', consent: { marketingOptIn: true, secretUser },
    })
    expect(dto).toEqual({ id: 4, message: 'My enquiry', property: 3, project: null, consent: { marketingOptIn: true } })
    expect(JSON.stringify(toPrivacyRecord('users', { ...secretUser, consent: { secretUser } }))).not.toMatch(/SECRET|TOKEN|mfaSecret|sessions/)
    expect(JSON.stringify(toPrivacyRecord('agents', { ...secretUser, user: secretUser, photo: media }))).not.toMatch(/SECRET|TOKEN|uploadedBy/)
  })

  it('fails closed for missing or unknown document classifications', () => {
    expect(canReadDocument(undefined)).toBe(false)
    expect(canReadDocument('typo', 'super_admin')).toBe(false)
    expect(canReadDocument('public')).toBe(true)
    expect(canReadDocument('customer')).toBe(false)
    expect(canReadDocument('customer', 'customer')).toBe(true)
    expect(canReadDocument('admin', 'agent')).toBe(false)
    expect(canReadDocument('super_admin', 'admin')).toBe(false)
  })
})
