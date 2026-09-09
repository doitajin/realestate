import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'

const mocks = vi.hoisted(() => ({
  find: vi.fn(), count: vi.fn(),
  user: { id: 7, role: 'admin', name: 'Agent' },
}))
vi.mock('payload', () => ({ getPayload: async () => mocks }))
vi.mock('@/lib/auth', () => ({ authenticate: async () => ({ user: mocks.user }) }))
vi.mock('@/payload.config', () => ({ default: {} }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`) } }))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'en', getTranslations: async () => (key: string) => key }))
vi.mock('@/lib/format', () => ({ loadCurrencyConfig: async () => {}, formatPrice: () => '' }))
vi.mock('@/components/ReviewProperty', () => ({ ReviewProperty: () => null }))
vi.mock('@/components/agent/FollowUpItem', () => ({ FollowUpItem: () => null }))
vi.mock('@/components/agent/FollowUpForm', () => ({ FollowUpForm: () => null }))
vi.mock('@/components/charts/BreakdownChart', () => ({ BreakdownChart: () => null }))
vi.mock('@/components/charts/BarChartCard', () => ({ BarChartCard: () => null }))
vi.mock('@/components/Pagination', () => ({ Pagination: () => null }))

import AgentDashboard from '../../src/app/(dashboard)/[locale]/dashboard/agent/page'
import AgentCalendarPage from '../../src/app/(dashboard)/[locale]/dashboard/agent/calendar/page'
import AgentFollowUpsPage from '../../src/app/(dashboard)/[locale]/dashboard/agent/follow-ups/page'
import { ReviewProperty } from '../../src/components/ReviewProperty'
import { StatCard } from '../../src/components/StatCard'
import { BreakdownChart } from '../../src/components/charts/BreakdownChart'

function elements(node: any): ReactElement<any>[] {
  if (Array.isArray(node)) return node.flatMap(elements)
  if (!node || typeof node !== 'object' || !node.props) return []
  return [node, ...elements(node.props.children)]
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.find.mockResolvedValue({ docs: [], totalDocs: 0, totalPages: 1 })
  mocks.count.mockImplementation(async ({ where }) => ({ totalDocs: where.and ? 250 : 3000 }))
})

describe('dashboard pages with mocked Payload', () => {
  it('uses full counts for cards/charts and small scoped previews', async () => {
    mocks.find.mockImplementation(async (options) => options.collection === 'properties'
      ? { docs: [{ id: 1, status: 'approved', title: 'Ready' }], totalDocs: 30, totalPages: 2 }
      : { docs: [], totalDocs: 350, totalPages: 44 })
    const tree = elements(await AgentDashboard({ searchParams: Promise.resolve({ page: '2' }) }))
    const cards = tree.filter((node) => node.type === StatCard)
    expect(cards.find((node) => node.props.label === 'agent.newLeads')?.props.value).toBe(250)
    expect(cards.find((node) => node.props.label === 'agent.todaysFollowUps')?.props.value).toBe(350)
    expect(cards.find((node) => node.props.label === 'agent.assignedProperties')?.props.value).toBe(3000)
    expect(tree.find((node) => node.type === BreakdownChart)?.props.data[0].value).toBe(250)
    expect(tree.find((node) => node.type === ReviewProperty)?.props.status).toBe('approved')
    const queries = mocks.find.mock.calls.map(([options]) => options)
    expect(queries).toHaveLength(3)
    expect(queries.find((options) => options.collection === 'properties')).toMatchObject({ page: 2, limit: 20, where: { status: { in: ['pending_review', 'approved', 'rejected'] } } })
    expect(queries.find((options) => options.collection === 'follow-ups')).toMatchObject({ limit: 8, where: { and: [{ agent: { equals: 7 } }, expect.any(Object)] } })
    const viewing = queries.find((options) => options.collection === 'viewing-requests')
    expect(viewing).toMatchObject({ limit: 8, where: { and: [expect.any(Object), { status: { in: ['requested', 'pending_confirmation', 'confirmed', 'rescheduled'] } }, { requestedDate: { greater_than_equal: expect.any(String), less_than: expect.any(String) } }] } })
    for (const options of queries) expect(options).toMatchObject({ user: { id: 7 }, overrideAccess: false })
  })

  it('paginates current calendar records independently from historical records', async () => {
    mocks.find.mockResolvedValue({ docs: [], totalDocs: 300, totalPages: 12 })
    await AgentCalendarPage({ searchParams: Promise.resolve({ page: '9' }) })
    expect(mocks.find).toHaveBeenLastCalledWith(expect.objectContaining({ page: 9, limit: 25, sort: ['requestedDate', 'id'], where: { assignedAgent: { equals: 7 }, requestedDate: { greater_than_equal: expect.any(String) } } }))
    await AgentCalendarPage({ searchParams: Promise.resolve({ window: 'history', page: '2' }) })
    expect(mocks.find).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, limit: 25, sort: ['-requestedDate', 'id'], where: { assignedAgent: { equals: 7 }, requestedDate: { less_than: expect.any(String) } } }))
  })

  it('fetches four independent follow-up pages so history cannot starve today', async () => {
    mocks.find.mockResolvedValue({ docs: [], totalDocs: 300, totalPages: 15 })
    const tree = elements(await AgentFollowUpsPage({ searchParams: Promise.resolve({ overdue: '2', today: '3', upcoming: '4', done: '12' }) }))
    expect(mocks.find.mock.calls.map(([options]) => options.page)).toEqual([2, 3, 4, 12])
    for (const [options] of mocks.find.mock.calls) expect(options).toMatchObject({ limit: 20, user: { id: 7 }, overrideAccess: false })
    const nextLink = tree.find((node) => typeof node.props.href === 'string' && node.props.href.includes('today=4'))
    expect(nextLink?.props.href).toContain('overdue=2')
    expect(nextLink?.props.href).toContain('done=12')
    expect(nextLink?.props.href).toContain('#today')
  })

  it.each([AgentDashboard, AgentCalendarPage, AgentFollowUpsPage])('propagates query failures instead of rendering empty success (%s)', async (Page) => {
    mocks.find.mockRejectedValue(new Error('Database unavailable'))
    await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow('Database unavailable')
  })

  it.each([AgentDashboard, AgentCalendarPage, AgentFollowUpsPage])('recovers an out-of-range page (%s)', async (Page) => {
    await expect(Page({ searchParams: Promise.resolve({ page: '99', today: '99' }) })).rejects.toThrow('redirect:')
  })
})
