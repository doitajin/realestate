import Link from 'next/link'

const roleLinks = (role: string) => {
  if (role === 'admin' || role === 'super_admin') {
    return [
      { href: '/dashboard/admin', label: 'Super Admin' },
      { href: '/dashboard/admin/reports', label: 'Reports' },
      { href: '/dashboard/admin#approvals', label: 'Approvals' },
      { href: '/dashboard/admin#leads', label: 'Leads' },
      { href: '/dashboard/admin#viewings', label: 'Viewings' },
      { href: '/dashboard/admin#customers', label: 'Customers' },
      { href: '/dashboard/admin#agents', label: 'Agents' },
    ]
  }
  if (role === 'agent') {
    return [
      { href: '/dashboard/agent', label: 'Overview' },
      { href: '/dashboard/agent/properties', label: 'My Properties' },
      { href: '/dashboard/agent/leads', label: 'My Leads' },
      { href: '/dashboard/agent/follow-ups', label: 'Follow-ups' },
      { href: '/dashboard/agent/calendar', label: 'Calendar' },
      { href: '/dashboard/agent/availability', label: 'Availability' },
      { href: '/dashboard/agent/customers', label: 'Customers' },
      { href: '/dashboard/agent/notifications', label: 'Notifications' },
      { href: '/dashboard/agent/performance', label: 'Performance' },
      { href: '/dashboard/agent/profile', label: 'Profile' },
    ]
  }
  return [
    { href: '/dashboard/customer', label: 'Overview' },
    { href: '/dashboard/customer/enquiries', label: 'My Enquiries' },
    { href: '/dashboard/customer/viewings', label: 'My Viewings' },
    { href: '/dashboard/customer/saved-searches', label: 'Saved Searches' },
    { href: '/dashboard/customer/notifications', label: 'Notifications' },
    { href: '/dashboard/customer/profile', label: 'Profile' },
  ]
}

export const DashboardNav = ({ role, name }: { role: string; name: string }) => {
  const links = roleLinks(role)
  const isAdmin = role === 'admin' || role === 'super_admin'

  return (
    <aside className="dashboard-nav">
      <div className="dashboard-nav-user">
        <span className="dashboard-nav-name">{name}</span>
        <span className="dashboard-nav-role">{role.replace('_', ' ')}</span>
      </div>
      <nav>
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="dashboard-nav-link">
            {link.label}
          </Link>
        ))}
        {isAdmin && (
          <a href="/admin" target="_blank" rel="noreferrer" className="dashboard-nav-link">
            CMS (Payload)
          </a>
        )}
      </nav>
    </aside>
  )
}