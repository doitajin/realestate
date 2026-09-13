import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  user: null as null | { id: number; role: string },
}))

vi.mock('payload', () => ({ getPayload: async () => ({}) }))
vi.mock('@/lib/auth', () => ({ authenticate: async () => ({ user: mocks.user }) }))
vi.mock('@/payload.config', () => ({ default: {} }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`)
  },
}))
vi.mock('next-intl/server', () => ({
  getLocale: async () => 'en',
  getTranslations: async () => (key: string) => key,
}))
vi.mock('@/lib/siteSettings', () => ({ buildPageMetadata: async () => ({}) }))

import BecomeAnAgentPage from '../../src/app/(frontend)/[locale]/become-an-agent/page'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.user = null
})

describe('become-an-agent page guard', () => {
  it('renders the form for signed-out visitors', async () => {
    await expect(BecomeAnAgentPage()).resolves.toBeDefined()
  })

  it('renders the form for customers and admins', async () => {
    for (const role of ['customer', 'admin', 'super_admin']) {
      mocks.user = { id: 1, role }
      await expect(BecomeAnAgentPage()).resolves.toBeDefined()
    }
  })

  it('redirects an already-authenticated agent to their dashboard', async () => {
    mocks.user = { id: 9, role: 'agent' }
    await expect(BecomeAnAgentPage()).rejects.toThrow('redirect:/en/dashboard/agent')
  })
})
