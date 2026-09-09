import { describe, expect, it, vi } from 'vitest'
import type { Payload, Where } from 'payload'
import { ACTIVE_VIEWING_STATUSES, dashboardDay, dashboardPage, dashboardStatusCounts, followUpBuckets, propertyReviewActions } from '../../src/lib/dashboard'

// Minimal evaluator for the query operators emitted by the dashboard helpers.
function matches(doc: Record<string, string>, where: Where): boolean {
  return Object.entries(where).every(([key, condition]) => {
    if (key === 'and') return (condition as Where[]).every((part) => matches(doc, part))
    const value = doc[key]
    return Object.entries(condition).every(([operator, operand]) => {
      if (operator === 'in') return (operand as string[]).includes(value)
      if (operator === 'equals') return value === operand
      if (operator === 'less_than') return value < (operand as string)
      if (operator === 'greater_than_equal') return value >= (operand as string)
      throw new Error(`Unsupported test operator: ${operator}`)
    })
  })
}

describe('dashboard queries', () => {
  it('counts more than 200 records without fetching documents and retains unknown statuses', async () => {
    const docs = [
      ...Array.from({ length: 325 }, () => ({ status: 'new', assignedAgent: '7' })),
      ...Array.from({ length: 220 }, () => ({ status: 'converted', assignedAgent: '7' })),
      { status: 'legacy', assignedAgent: '7' },
      { status: 'new', assignedAgent: '8' },
    ]
    const count = vi.fn(async ({ where }) => ({ totalDocs: docs.filter((doc) => matches(doc, where)).length }))
    const payload = { count, find: vi.fn() } as unknown as Payload
    const user = { id: 7, role: 'agent' } as any
    const result = await dashboardStatusCounts(payload, 'enquiries', { assignedAgent: { equals: '7' } }, ['new', 'converted'], user)
    expect(result).toEqual({ totalDocs: 546, series: [{ label: 'new', value: 325 }, { label: 'converted', value: 220 }, { label: 'unknown', value: 1 }] })
    expect(payload.find).not.toHaveBeenCalled()
    expect(count).toHaveBeenCalledTimes(3)
    for (const [options] of count.mock.calls) expect(options).toMatchObject({ user, overrideAccess: false })
  })

  it('propagates database failures instead of returning zero counts', async () => {
    const payload = { count: vi.fn().mockRejectedValue(new Error('Database unavailable')) } as unknown as Payload
    await expect(dashboardStatusCounts(payload, 'properties', {}, ['draft'], {} as any)).rejects.toThrow('Database unavailable')
  })

  it('places each task in exactly one status-aware date bucket, including boundaries', () => {
    const now = new Date(2026, 8, 9, 12)
    const { today, tomorrow } = dashboardDay(now)
    const past = new Date(new Date(today).getTime() - 1).toISOString()
    const buckets = followUpBuckets(now)
    for (const status of ['pending', 'in_progress', 'overdue', 'completed', 'cancelled']) {
      for (const [dueDate, dateBucket] of [[past, 'overdue'], [today, 'today'], [tomorrow, 'upcoming']]) {
        const expected = ['completed', 'cancelled'].includes(status) ? 'done' : dateBucket
        expect(Object.entries(buckets).filter(([, where]) => matches({ status, dueDate }, where)).map(([key]) => key)).toEqual([expected])
      }
    }
  })

  it('excludes cancelled and terminal viewings from active counts', () => {
    expect(ACTIVE_VIEWING_STATUSES).toEqual(['requested', 'pending_confirmation', 'confirmed', 'rescheduled'])
  })

  it.each([undefined, ['2'], '', '0', '-1', '1.5', '2abc', 'Infinity', '9007199254740992'])('normalizes invalid page %j', (value) => {
    expect(dashboardPage(value)).toBe(1)
  })

  it('accepts later pages', () => expect(dashboardPage('12')).toBe(12))

  it('matches the review endpoint transition rules', () => {
    expect(propertyReviewActions('pending_review')).toEqual(['approve', 'publish', 'reject'])
    expect(propertyReviewActions('approved')).toEqual(['publish', 'reject'])
    for (const status of ['rejected', 'published', 'draft', 'archived']) expect(propertyReviewActions(status)).toEqual([])
  })
})
