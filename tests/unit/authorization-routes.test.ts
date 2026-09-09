import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  user: { id: 7, role: 'customer' } as any,
  find: vi.fn(), findByID: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(),
}))
vi.mock('payload', () => ({ getPayload: async () => state }))
vi.mock('@/payload.config', () => ({ default: {} }))
vi.mock('@/lib/auth', () => ({ authenticate: async () => ({ user: state.user }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
import { GET as reviews, POST as createReview } from '../../src/app/api/reviews/route'
import { PATCH as updateReview, DELETE as deleteReview } from '../../src/app/api/reviews/[id]/route'
import { PATCH as updateLead } from '../../src/app/api/agent/leads/[id]/route'
import { POST as createFollowUp, PATCH as updateFollowUp } from '../../src/app/api/agent/follow-ups/route'
import { POST as createAvailability, DELETE as deleteAvailability } from '../../src/app/api/agent/availability/route'
import { GET as exportData } from '../../src/app/api/privacy/export/route'

const request = (body: any, method = 'POST') => new Request('https://example.com/api/test?id=5', {
  method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
})
const params = { params: Promise.resolve({ id: '5' }) }

describe('custom route access enforcement', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    state.user = { id: 7, role: 'customer' }
    state.create.mockResolvedValue({ id: 1, status: 'pending' })
    state.update.mockResolvedValue({ id: 5, status: 'pending' })
    state.delete.mockResolvedValue({ id: 5 })
    state.find.mockResolvedValue({ docs: [], page: 1, totalPages: 1, totalDocs: 0 })
  })

  it('review creation explicitly enforces collection and field access', async () => {
    expect((await createReview(request({ targetType: 'property', targetId: 1, overall: 5, comment: 'This is a sufficiently long review.' }))).status).toBe(201)
    expect(state.create).toHaveBeenCalledWith(expect.objectContaining({ user: state.user, overrideAccess: false, depth: 0 }))
  })

  it.each([['PATCH', updateReview], ['DELETE', deleteReview]] as const)('review %s honors collection rejection without writing', async (method, handler) => {
    const operation = method === 'PATCH' ? state.update : state.delete
    operation.mockImplementation(async (options: any) => {
      if (options.overrideAccess === false) throw new Error('Forbidden')
      return { id: 5, status: 'approved' }
    })
    const response = await handler(method === 'PATCH' ? request({ comment: 'Edit another review' }, 'PATCH') : new Request('https://example.com'), params)
    expect(response.status).toBe(403)
    expect(operation).toHaveBeenCalledWith(expect.objectContaining({ user: state.user, overrideAccess: false }))
  })

  it('anonymous review responses omit protected fields even if a mock returns them', async () => {
    state.find.mockResolvedValue({ docs: [{ id: 5, overall: 4, customer: { name: 'Reader', email: 'SECRET' }, sourceViewing: { notes: 'SECRET' }, moderationNote: 'SECRET' }] })
    const response = await reviews(new Request('https://example.com/api/reviews?targetType=property&targetId=1'))
    expect(state.find).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false, where: { and: [{ status: { equals: 'approved' } }, { property: { equals: '1' } }] } }))
    expect(JSON.stringify(await response.json())).not.toContain('SECRET')
  })

  it('an unassigned lead cannot be updated or logged', async () => {
    state.user = { id: 7, role: 'agent' }
    const response = await updateLead(request({ status: 'contacted' }, 'PATCH'), params)
    expect(response.status).toBe(404)
    expect(state.find).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false, where: { and: [{ id: { equals: 5 } }, { assignedAgent: { equals: 7 } }] } }))
    expect(state.update).not.toHaveBeenCalled()
    expect(state.create).not.toHaveBeenCalled()
  })

  it('assigned lead updates and activity creation both enforce access', async () => {
    state.user = { id: 7, role: 'agent' }
    state.find.mockResolvedValue({ docs: [{ id: 5, status: 'new' }] })
    expect((await updateLead(request({ status: 'contacted' }, 'PATCH'), params)).status).toBe(200)
    expect(state.update).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false, user: state.user }))
    expect(state.create).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false, user: state.user }))
  })

  it('follow-up writes enforce access and cannot reference an unassigned lead', async () => {
    state.user = { id: 7, role: 'agent' }
    expect((await updateFollowUp(request({ id: 5, status: 'completed' }, 'PATCH'))).status).toBe(200)
    expect(state.update).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false, user: state.user }))
    expect((await createFollowUp(request({ title: 'Call', dueDate: '2026-09-10', lead: 8 }))).status).toBe(403)
    expect(state.create).not.toHaveBeenCalled()
    expect((await createFollowUp(request({ title: 'Call', dueDate: '2026-09-10' }))).status).toBe(201)
    expect(state.create).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false, user: state.user }))
  })

  it('availability creation enforces access and deletion keeps super-admin-only policy', async () => {
    state.user = { id: 7, role: 'agent' }
    expect((await createAvailability(request({ kind: 'recurring', dayOfWeek: 'monday', startTime: '09:00', endTime: '17:00' }))).status).toBe(201)
    expect(state.create).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false, user: state.user }))
    expect((await deleteAvailability(new Request('https://example.com/api/test?id=5'))).status).toBe(403)
    expect(state.delete).not.toHaveBeenCalled()
    state.user.role = 'super_admin'
    expect((await deleteAvailability(new Request('https://example.com/api/test?id=5'))).status).toBe(200)
    expect(state.delete).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false }))
  })

  it('export scopes every collection and serializes only the subject data', async () => {
    state.findByID.mockResolvedValue({ id: 7, email: 'me@example.com', name: 'Me', sessions: ['SECRET'], mfaSecret: 'SECRET' })
    state.find.mockImplementation(async () => ({ docs: [{
      id: 5, message: 'My enquiry', assignedAgent: { email: 'SECRET', sessions: ['SECRET'] },
      internalNotes: 'SECRET', user: { email: 'SECRET' },
    }] }))
    const response = await exportData()
    expect(response.status).toBe(200)
    expect(await response.text()).not.toContain('SECRET')
    expect(response.headers.get('cache-control')).toBe('no-store')
    for (const [options] of state.find.mock.calls) {
      expect(options.where).toBeTruthy()
      expect(options.depth).toBe(0)
      expect(options.overrideAccess).toBe(options.collection === 'consent-logs')
      expect(options.user).toEqual(state.user)
    }
    expect(state.findByID).toHaveBeenCalledWith(expect.objectContaining({ id: 7, overrideAccess: false, depth: 0 }))
  })
})
