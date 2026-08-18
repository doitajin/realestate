import Link from 'next/link'
import React from 'react'
import { LogoutButton } from '@/components/LogoutButton'

type HeaderUser = { id: number | string; name?: string; role?: string } | null

const dashboardHref = (role?: string) => {
  if (role === 'super_admin' || role === 'admin') return '/admin'
  if (role === 'agent') return '/dashboard/agent'
  return '/dashboard/customer'
}

export const Header = ({ user }: { user: HeaderUser }) => (
  <header className="site-header">
    <div className="container site-header-inner">
      <Link href="/" className="brand">
        RealEstate<span>.om</span>
      </Link>
      <nav className="site-nav">
        <Link href="/properties">Buy</Link>
        <Link href="/properties?purpose=rent">Rent</Link>
        <Link href="/projects">Projects</Link>
        <Link href="/developers">Developers</Link>
        <Link href="/locations">Locations</Link>
        <Link href="/agents">Agents</Link>
        <Link href="/become-an-agent">Become an agent</Link>
        <Link href="/favorites">Favorites</Link>
      </nav>
      <div className="site-header-actions">
        {user ? (
          <div className="user-menu">
            <span className="user-name">{user.name || 'Account'}</span>
            <div className="user-menu-dropdown">
              <Link href={dashboardHref(user.role)} className="user-menu-link">
                Dashboard
              </Link>
              <LogoutButton />
            </div>
          </div>
        ) : (
          <>
            <Link href="/login" className="btn-ghost">
              Login
            </Link>
            <Link href="/register" className="btn-primary">
              Sign up
            </Link>
          </>
        )}
      </div>
    </div>
  </header>
)
