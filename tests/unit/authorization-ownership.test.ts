import { describe, expect, it, vi } from 'vitest'

vi.mock('@/hooks/review.hooks', () => ({
  normalizeReviewTarget: vi.fn(), enforceReviewRules: vi.fn(), stampReviewModeration: vi.fn(),
  syncRatingSummaryAfterChange: vi.fn(), syncRatingSummaryAfterDelete: vi.fn(),
}))
vi.mock('@/hooks/crm.hooks', () => ({
  setEnquiryReference: vi.fn(),
  setViewingReference: vi.fn(),
  enforceAgentLeadScope: vi.fn(),
}))
import { Reviews } from '../../src/collections/Reviews'
import { FollowUps } from '../../src/collections/FollowUps'
import { LeadActivities } from '../../src/collections/LeadActivities'
import { AgentAvailability } from '../../src/collections/AgentAvailability'
import { Enquiries } from '../../src/collections/Enquiries'
import { crmWrite, isAuthenticated } from '../../src/access'

describe('authoritative ownership policies used by custom routes', () => {
  it.each(['update', 'delete'] as const)('review %s restricts customers to their own pending records', async (operation) => {
    const access = Reviews.access![operation]!
    expect(await access({ req: { user: { id: 7, role: 'customer' } } } as any)).toEqual({
      and: [{ customer: { equals: 7 } }, { status: { equals: 'pending' } }],
    })
    expect(await access({ req: { user: null } } as any)).toBe(false)
    expect(await access({ req: { user: { id: 7, role: 'agent' } } } as any)).toBe(false)
  })

  it('follow-up updates are restricted to the acting agent', async () => {
    expect(await FollowUps.access!.update!({ req: { user: { id: 7, role: 'agent' } } } as any))
      .toEqual({ agent: { equals: 7 } })
  })

  it('CRM updates do not give an agent arbitrary customer rows', async () => {
    expect(await crmWrite('customer')({ req: { user: { id: 7, role: 'agent' } } } as any))
      .toEqual({ or: [{ assignedAgent: { equals: 7 } }, { customer: { equals: 7 } }] })
  })

  it('availability deletion is not granted by ownership or admin role', async () => {
    for (const role of ['customer', 'agent', 'admin']) {
      expect(await AgentAvailability.access!.delete!({ req: { user: { id: 7, role } } } as any)).toBe(false)
    }
    expect(await AgentAvailability.access!.delete!({ req: { user: { id: 7, role: 'super_admin' } } } as any)).toBe(true)
  })

  // ── Phase 1: write-side gaps ──────────────────────────────────────────

  it('enquiries can no longer be created by an anonymous caller', async () => {
    expect(await Enquiries.access!.create!({ req: { user: null } } as any)).toBe(false)
    expect(await Enquiries.access!.create!({ req: { user: { id: 1, role: 'customer' } } } as any)).toBe(true)
    expect(await Enquiries.access!.create!({ req: { user: { id: 1, role: 'agent' } } } as any)).toBe(true)
    expect(await Enquiries.access!.create!({ req: { user: { id: 1, role: 'admin' } } } as any)).toBe(true)
  })

  it('availability create is row-scoped: an agent cannot create for another agent', async () => {
    const create = AgentAvailability.access!.create!
    // No agent supplied -> defaults to caller -> allowed
    expect(await create({ req: { user: { id: 7, role: 'agent' } }, data: {} } as any)).toBe(true)
    // Same agent explicitly -> allowed
    expect(await create({ req: { user: { id: 7, role: 'agent' } }, data: { agent: 7 } } as any)).toBe(true)
    // Different agent -> rejected
    expect(await create({ req: { user: { id: 7, role: 'agent' } }, data: { agent: 99 } } as any)).toBe(false)
    // Non-agent role -> rejected
    expect(await create({ req: { user: { id: 7, role: 'customer' } }, data: {} } as any)).toBe(false)
    // Anonymous -> rejected
    expect(await create({ req: { user: null }, data: {} } as any)).toBe(false)
    // Admins may create for anyone
    expect(await create({ req: { user: { id: 1, role: 'admin' } }, data: { agent: 99 } } as any)).toBe(true)
  })

  it('availability update is row-scoped for agents', async () => {
    expect(await AgentAvailability.access!.update!({ req: { user: { id: 7, role: 'agent' } } } as any))
      .toEqual({ agent: { equals: 7 } })
    expect(await AgentAvailability.access!.update!({ req: { user: { id: 1, role: 'admin' } } } as any)).toBe(true)
    expect(await AgentAvailability.access!.update!({ req: { user: null } } as any)).toBe(false)
  })

  it('isAuthenticated helper matches the enquiry create policy', async () => {
    expect(await isAuthenticated({ req: { user: null } } as any)).toBe(false)
    expect(await isAuthenticated({ req: { user: { id: 1, role: 'customer' } } } as any)).toBe(true)
  })

  it('lead-activity and follow-up create remain agent-or-above (boolean)', async () => {
    expect(await LeadActivities.access!.create!({ req: { user: null } } as any)).toBe(false)
    expect(await LeadActivities.access!.create!({ req: { user: { id: 1, role: 'customer' } } } as any)).toBe(false)
    expect(await LeadActivities.access!.create!({ req: { user: { id: 1, role: 'agent' } } } as any)).toBe(true)
    expect(await LeadActivities.access!.create!({ req: { user: { id: 1, role: 'admin' } } } as any)).toBe(true)
    expect(await FollowUps.access!.create!({ req: { user: { id: 1, role: 'agent' } } } as any)).toBe(true)
  })
})
