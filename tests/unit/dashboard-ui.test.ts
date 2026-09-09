import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ values: [] as any[], index: 0, refresh: vi.fn() }))
vi.mock('react', async (importOriginal) => ({
  ...await importOriginal<typeof import('react')>(),
  useState: (initial: any) => {
    const index = state.index++
    if (!(index in state.values)) state.values[index] = initial
    return [state.values[index], (value: any) => { state.values[index] = value }]
  },
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: state.refresh }), useSearchParams: () => new URLSearchParams() }))
vi.mock('next-intl', () => ({ useLocale: () => 'en', useTranslations: () => (key: string) => key }))
vi.mock('@/lib/useInlineForm', () => ({
  useInlineForm: () => ({ err: () => '', validateAll: () => ({}), touch: vi.fn(), revalidate: vi.fn(), setServerError: vi.fn() }),
  InlineError: () => null,
}))
import { FollowUpItem } from '../../src/components/agent/FollowUpItem'
import { ReviewProperty } from '../../src/components/ReviewProperty'
import { FilterPanel } from '../../src/components/FilterPanel'

function elements(node: any): any[] {
  if (Array.isArray(node)) return node.flatMap(elements)
  if (!node || typeof node !== 'object' || !node.props) return []
  return [node, ...elements(node.props.children)]
}

function followUp(status = 'pending') {
  state.index = 0
  return elements(FollowUpItem({ id: 1, title: 'Call', status, priority: 'normal' }))
}

beforeEach(() => {
  state.values = []
  state.index = 0
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('follow-up action feedback', () => {
  it.each([
    ['HTTP', () => Promise.resolve(new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 })), 'Forbidden'],
    ['non-JSON HTTP', () => Promise.resolve(new Response('Unavailable', { status: 503 })), 'Could not update follow-up. Please try again.'],
    ['network', () => Promise.reject(new Error('Network failed')), 'Network failed'],
  ])('shows %s errors and does not refresh', async (_label, response, message) => {
    vi.stubGlobal('fetch', vi.fn(response as () => Promise<Response>))
    const button = followUp().find((node) => node.type === 'button')
    await button.props.onClick()
    const tree = followUp()
    expect(tree.find((node) => node.props.role === 'alert')?.props.children).toBe(message)
    expect(tree.find((node) => node.type === 'button')?.props.disabled).toBe(false)
    expect(state.refresh).not.toHaveBeenCalled()
  })

  it('refreshes only after success and permits overdue tasks to complete', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetch)
    await followUp('overdue').find((node) => node.type === 'button').props.onClick()
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ id: 1, status: 'completed' })
    expect(state.refresh).toHaveBeenCalledTimes(1)
    expect(followUp('overdue').some((node) => node.props.role === 'alert')).toBe(false)
  })

  it.each(['completed', 'cancelled'])('does not render active actions for %s', (status) => {
    expect(followUp(status).filter((node) => node.type === 'button')).toHaveLength(0)
  })
})

describe('review and filter UI', () => {
  it.each([
    ['pending_review', ['approve', 'Publish', 'reject']],
    ['approved', ['Publish', 'reject']],
    ['rejected', []],
  ])('renders valid, distinctly labeled actions for %s', (status, expected) => {
    const tree = elements(ReviewProperty({ id: 1, status }))
    expect(tree.filter((node) => node.type === 'button').map((node) => node.props.children)).toEqual(expected)
  })

  it('keeps both filter toggle and close controls available below lg', () => {
    const tree = elements(FilterPanel({ types: [], locations: [], params: {} }))
    const toggle = tree.find((node) => node.props['aria-expanded'] === false)
    const close = tree.find((node) => node.props['aria-label'] === 'close')
    expect(toggle.props.className).toContain('lg:!hidden')
    expect(close.props.className).toContain('lg:!hidden')
    expect(toggle.props.className).not.toContain('md:!hidden')
    expect(close.props.className).not.toContain('md:!hidden')
    toggle.props.onClick()
    state.index = 0
    const openTree = elements(FilterPanel({ types: [], locations: [], params: {} }))
    expect(openTree.find((node) => node.type === 'aside').props.className).toContain('!block')
  })
})
