import { beforeEach, describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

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

// Keep the assertions on the access guard itself, not the surrounding chrome.
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) =>
    React.createElement('a', { href }, children),
}))
vi.mock('@/components/primitives/Breadcrumbs', () => ({ Breadcrumbs: () => null }))
vi.mock('@/components/primitives/PageHeader', () => ({
  PageHeader: ({ title }: { title?: string }) =>
    React.createElement('h1', null, title ?? null),
}))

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

  it('shows an agent status panel (not a redirect) for an existing agent', async () => {
    mocks.user = { id: 9, role: 'agent' }

    // Agents keep access to this page — it doubles as their application/status
    // view, so it must render the "already an agent" panel with a CTA to the
    // agent dashboard rather than bouncing them away.
    const html = renderToStaticMarkup(await BecomeAnAgentPage())

    expect(html).toContain('alreadyAgentTitle')
    expect(html).toContain('/en/dashboard/agent')
    // The sign-up form branch must not render for an agent.
    expect(html).not.toContain('pageTitle')
  })
})
