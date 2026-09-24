'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath, stripLocale } from '@/i18n/path'
import { routing } from '@/i18n/routing'
import { avatarInitials } from '@/lib/avatar'
import { LogoutButton } from '@/components/LogoutButton'

type LinkItem = { href: string; label: string; external?: boolean }
type Group = { label: string; links: LinkItem[] }

function roleGroups(role: string, t: ReturnType<typeof useTranslations<'dashboard'>>): Group[] {
  if (role === 'admin' || role === 'super_admin') {
    return [
      {
        label: t('groups.overview'),
        links: [
          { href: '/dashboard/admin', label: t('admin.controlCenter') },
          { href: '/dashboard/admin/notifications', label: t('admin.notificationsTitle') },
        ],
      },
      {
        label: t('groups.manage'),
        links: [
          { href: '/dashboard/admin/reports', label: t('admin.reports') },
          { href: '/dashboard/admin/users', label: t('admin.userManagement') },
          { href: '/admin/collections/properties', label: t('admin.approvals'), external: true },
          { href: '/admin/collections/enquiries', label: t('admin.leads'), external: true },
          { href: '/admin/collections/viewing-requests', label: t('admin.viewings'), external: true },
          { href: '/admin/collections/users', label: t('admin.customers'), external: true },
          { href: '/admin/collections/agents', label: t('admin.agents'), external: true },
          { href: '/dashboard/admin/reviews', label: t('admin.reviews') },
        ],
      },
      {
        label: t('groups.tools'),
        links: [
          { href: '/dashboard/admin/security', label: t('admin.securityAuditCenter') },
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

// `href` arrives locale-prefixed (`/en/dashboard/admin/users`) while the exact-
// match index routes are defined unprefixed — comparing the two directly made
// the index branch dead, so "Control Center" highlighted on every child route.
// Strip the locale from both sides before comparing.
const isActive = (pathname: string, href: string) => {
  const base = stripLocale(href.split('#')[0], routing.locales)
  const bare = stripLocale(pathname, routing.locales)
  if (base === '/dashboard/agent' || base === '/dashboard/customer' || base === '/dashboard/admin') {
    return bare === base
  }
  return bare === base || bare.startsWith(base + '/')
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
    <aside className="dash-nav">
      <div className="dash-nav-identity">
        <div className="dash-nav-avatar">
          {avatarUrl ? <img src={avatarUrl} alt={name} /> : avatarInitials(name)}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-base-content">{name}</div>
          <span className="dash-capitalize">{role.replace('_', ' ')}</span>
        </div>
      </div>
      <nav aria-label="Dashboard">
        <ul className="menu menu-sm gap-1 w-full">
          {items}
          {isAdmin && (
            <>
              <li>
                <a href="/admin" target="_blank" rel="noreferrer">
                  CMS (Payload)
                </a>
              </li>
              <li>
                <LogoutButton />
              </li>
            </>
          )}
        </ul>
      </nav>
    </aside>
  )
}