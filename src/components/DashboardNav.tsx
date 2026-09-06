'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'

type LinkItem = { href: string; label: string; external?: boolean }
type Group = { label: string; links: LinkItem[] }

function roleGroups(role: string, t: ReturnType<typeof useTranslations<'dashboard'>>): Group[] {
  if (role === 'admin' || role === 'super_admin') {
    return [
      { label: t('groups.overview'), links: [{ href: '/dashboard/admin', label: t('admin.controlCenter') }] },
      {
        label: t('groups.manage'),
        links: [
          { href: '/dashboard/admin/reports', label: t('admin.reports') },
          { href: '/admin/collections/properties', label: t('admin.approvals'), external: true },
          { href: '/admin/collections/enquiries', label: t('admin.leads'), external: true },
          { href: '/admin/collections/viewing-requests', label: t('admin.viewings'), external: true },
          { href: '/admin/collections/users', label: t('admin.customers'), external: true },
          { href: '/admin/collections/agents', label: t('admin.agents'), external: true },
        ],
      },
      {
        label: t('groups.tools'),
        links: [
          { href: '/dashboard/mfa', label: t('admin.mfa') },
          { href: '/dashboard/admin/notification-templates', label: t('admin.notificationTemplates') },
        ],
      },
    ]
  }
  if (role === 'agent') {
    return [
      { label: t('groups.overview'), links: [{ href: '/dashboard/agent', label: t('common.dashboard') }] },
      {
        label: t('groups.work'),
        links: [
          { href: '/dashboard/agent/properties', label: t('agent.myProperties') },
          { href: '/dashboard/agent/leads', label: t('agent.myLeads') },
          { href: '/dashboard/agent/follow-ups', label: t('agent.followUps') },
          { href: '/dashboard/agent/calendar', label: t('agent.calendar') },
          { href: '/dashboard/agent/availability', label: t('agent.availability') },
          { href: '/dashboard/agent/customers', label: t('agent.customers') },
        ],
      },
      {
        label: t('groups.account'),
        links: [
          { href: '/dashboard/agent/notifications', label: t('common.notifications') },
          { href: '/dashboard/agent/performance', label: t('agent.performance') },
          { href: '/dashboard/agent/profile', label: t('common.profile') },
        ],
      },
    ]
  }
  return [
    { label: t('groups.overview'), links: [{ href: '/dashboard/customer', label: t('common.dashboard') }] },
    {
      label: t('groups.activity'),
      links: [
        { href: '/dashboard/customer/enquiries', label: t('customer.myEnquiries') },
        { href: '/dashboard/customer/viewings', label: t('customer.myViewings') },
        { href: '/dashboard/customer/saved-searches', label: t('customer.savedSearches') },
        { href: '/favorites', label: t('customer.favorites') },
      ],
    },
    {
      label: t('groups.account'),
      links: [
        { href: '/dashboard/customer/notifications', label: t('common.notifications') },
        { href: '/dashboard/customer/profile', label: t('common.profile') },
      ],
    },
  ]
}

function initials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

const isActive = (pathname: string, href: string) => {
  const base = href.split('#')[0]
  if (base === '/dashboard/agent' || base === '/dashboard/customer' || base === '/dashboard/admin') {
    return pathname === base
  }
  return pathname === base || pathname.startsWith(base + '/')
}

export const DashboardNav = ({ role, name, avatarUrl }: { role: string; name: string; avatarUrl?: string | null }) => {
  const pathname = usePathname()
  const locale = useLocale()
  const t = useTranslations('dashboard')
  const groups = roleGroups(role, t)
  const isAdmin = role === 'admin' || role === 'super_admin'

  const items = groups.flatMap((g) => [
    <li key={`t-${g.label}`} className="menu-title px-2 first:pt-0">{g.label}</li>,
      ...g.links.map((l) => {
        const localizedHref = l.external ? l.href : getLocalizedPath(locale, l.href)
        return (
          <li key={l.href}>
            <Link
              href={localizedHref}
              target={l.external ? '_blank' : undefined}
              rel={l.external ? 'noreferrer' : undefined}
              className={isActive(pathname, localizedHref) ? 'bg-primary/10 text-primary font-semibold' : ''}
            >
              {l.label}
            </Link>
          </li>
        )
      }),
  ])

  return (
    <aside className="card bg-base-100 border border-base-200 shadow-sm p-4 lg:sticky lg:top-24">
      <div className="mb-4 flex items-center gap-3 border-b border-base-200 pb-4">
        {avatarUrl ? (
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl overflow-hidden">
            <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
          </div>
        ) : (
          <div className="avatar placeholder">
            <div className="w-10 rounded-xl bg-primary text-primary-content">
              <span className="font-bold">{initials(name || 'U')}</span>
            </div>
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-base-content">{name}</div>
          <div className="badge badge-primary badge-xs mt-1 capitalize">{role.replace('_', ' ')}</div>
        </div>
      </div>
      <nav aria-label="Dashboard">
        <ul className="menu menu-sm gap-1">
          {items}
          {isAdmin && (
            <li>
              <a href="/admin" target="_blank" rel="noreferrer" className="text-base-content/70">
                CMS (Payload)
              </a>
            </li>
          )}
        </ul>
      </nav>
    </aside>
  )
}