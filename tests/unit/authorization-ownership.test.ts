import { describe, expect, it, vi } from 'vitest'

vi.mock('@/hooks/review.hooks', () => ({
  normalizeReviewTarget: vi.fn(), enforceReviewRules: vi.fn(), stampReviewModeration: vi.fn(),
  syncRatingSummaryAfterChange: vi.fn(), syncRatingSummaryAfterDelete: vi.fn(),
}))
import { Reviews } from '../../src/collections/Reviews'
import { FollowUps } from '../../src/collections/FollowUps'
import { AgentAvailability } from '../../src/collections/AgentAvailability'
import { crmWrite } from '../../src/access'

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
})
