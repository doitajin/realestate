'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

type LinkItem = { href: string; label: string; external?: boolean }
type Group = { label: string; links: LinkItem[] }

const roleGroups = (role: string): Group[] => {
  if (role === 'admin' || role === 'super_admin') {
    return [
      { label: 'Overview', links: [{ href: '/dashboard/admin', label: 'Control Center' }] },
      {
        label: 'Manage',
        links: [
          { href: '/dashboard/admin/reports', label: 'Reports' },
          { href: '/admin/collections/properties', label: 'Approvals', external: true },
          { href: '/admin/collections/enquiries', label: 'Leads', external: true },
          { href: '/admin/collections/viewing-requests', label: 'Viewings', external: true },
          { href: '/admin/collections/users', label: 'Customers', external: true },
          { href: '/admin/collections/agents', label: 'Agents', external: true },
        ],
      },
      { label: 'Tools', links: [
        { href: '/dashboard/mfa', label: 'MFA Settings' },
        { href: '/dashboard/admin/notification-templates', label: 'Notification Templates' },
      ] },
    ]
  }
  if (role === 'agent') {
    return [
      { label: 'Overview', links: [{ href: '/dashboard/agent', label: 'Dashboard' }] },
      {
        label: 'Work',
        links: [
          { href: '/dashboard/agent/properties', label: 'My Properties' },
          { href: '/dashboard/agent/leads', label: 'My Leads' },
          { href: '/dashboard/agent/follow-ups', label: 'Follow-ups' },
          { href: '/dashboard/agent/calendar', label: 'Calendar' },
          { href: '/dashboard/agent/availability', label: 'Availability' },
          { href: '/dashboard/agent/customers', label: 'Customers' },
        ],
      },
      {
        label: 'Account',
        links: [
          { href: '/dashboard/agent/notifications', label: 'Notifications' },
          { href: '/dashboard/agent/performance', label: 'Performance' },
          { href: '/dashboard/agent/profile', label: 'Profile' },
        ],
      },
    ]
  }
  return [
    { label: 'Overview', links: [{ href: '/dashboard/customer', label: 'Dashboard' }] },
    {
      label: 'Activity',
      links: [
        { href: '/dashboard/customer/enquiries', label: 'My Enquiries' },
        { href: '/dashboard/customer/viewings', label: 'My Viewings' },
        { href: '/dashboard/customer/saved-searches', label: 'Saved Searches' },
        { href: '/favorites', label: 'Favorites' },
      ],
    },
    {
      label: 'Account',
      links: [
        { href: '/dashboard/customer/notifications', label: 'Notifications' },
        { href: '/dashboard/customer/profile', label: 'Profile' },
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

export const DashboardNav = ({ role, name }: { role: string; name: string }) => {
  const pathname = usePathname()
  const groups = roleGroups(role)
  const isAdmin = role === 'admin' || role === 'super_admin'

  const items = groups.flatMap((g) => [
    <li key={`t-${g.label}`} className="menu-title px-2 first:pt-0">{g.label}</li>,
      ...g.links.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            target={l.external ? '_blank' : undefined}
            rel={l.external ? 'noreferrer' : undefined}
            className={isActive(pathname, l.href) ? 'bg-primary/10 text-primary font-semibold' : ''}
          >
            {l.label}
          </Link>
        </li>
      )),
  ])

  return (
    <aside className="card bg-base-100 border border-base-200 shadow-sm p-4 lg:sticky lg:top-24">
      <div className="mb-4 flex items-center gap-3 border-b border-base-200 pb-4">
        <div className="avatar placeholder">
          <div className="w-10 rounded-xl bg-primary text-primary-content">
            <span className="font-bold">{initials(name || 'U')}</span>
          </div>
        </div>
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
