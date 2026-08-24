'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

type LinkItem = { href: string; label: string }
type Group = { label: string; links: LinkItem[] }

const roleGroups = (role: string): Group[] => {
  if (role === 'admin' || role === 'super_admin') {
    return [
      { label: 'Overview', links: [{ href: '/dashboard/admin', label: 'Control Center' }] },
      {
        label: 'Manage',
        links: [
          { href: '/dashboard/admin/reports', label: 'Reports' },
          { href: '/dashboard/admin#approvals', label: 'Approvals' },
          { href: '/dashboard/admin#leads', label: 'Leads' },
          { href: '/dashboard/admin#viewings', label: 'Viewings' },
          { href: '/dashboard/admin#customers', label: 'Customers' },
          { href: '/dashboard/admin#agents', label: 'Agents' },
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

  return (
    <aside className="dashboard-nav">
      <div className="dashboard-nav-user">
        <span className="dashboard-avatar" aria-hidden>
          {initials(name || 'U')}
        </span>
        <span>
          <span className="dashboard-nav-name">{name}</span>
          <span className="dashboard-nav-role">{role.replace('_', ' ')}</span>
        </span>
      </div>
      <nav aria-label="Dashboard">
        {groups.map((group) => (
          <div className="dashboard-nav-group" key={group.label}>
            <p className="dashboard-nav-group-label">{group.label}</p>
            {group.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`dashboard-nav-link${isActive(pathname, link.href) ? ' is-active' : ''}`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        ))}
        {isAdmin && (
          <div className="dashboard-nav-group">
            <p className="dashboard-nav-group-label">CMS</p>
            <a
              href="/admin"
              target="_blank"
              rel="noreferrer"
              className="dashboard-nav-link"
            >
              CMS (Payload)
            </a>
          </div>
        )}
      </nav>
    </aside>
  )
}
