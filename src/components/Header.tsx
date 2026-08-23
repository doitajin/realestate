'use client'

import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { LogoutButton } from '@/components/LogoutButton'

type HeaderUser = { id: number | string; name?: string; role?: string } | null

const NAV = [
  { href: '/properties', label: 'Buy' },
  { href: '/properties?purpose=rent', label: 'Rent' },
  { href: '/projects', label: 'Projects' },
  { href: '/developers', label: 'Developers' },
  { href: '/locations', label: 'Locations' },
  { href: '/agents', label: 'Agents' },
  { href: '/become-an-agent', label: 'Become an agent' },
  { href: '/favorites', label: 'Favorites' },
]

const dashboardHref = (role?: string) => {
  if (role === 'super_admin' || role === 'admin') return '/admin'
  if (role === 'agent') return '/dashboard/agent'
  return '/dashboard/customer'
}

const isActive = (pathname: string, href: string) => {
  const base = href.split('?')[0]
  if (base === '/properties') {
    return pathname.startsWith('/properties')
  }
  return pathname === base || pathname.startsWith(base + '/')
}

export const Header = ({
  user,
  logoUrl,
  companyName,
}: {
  user: HeaderUser
  logoUrl?: string | null
  companyName?: string | null
}) => {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Site logo"
              className="brand-logo"
              style={{ height: '1.6rem', width: 'auto', objectFit: 'contain' }}
            />
          ) : (
            <span>{companyName || 'Real Estate'}</span>
          )}
        </Link>

        <nav className={`site-nav ${open ? 'open' : ''}`} aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={isActive(pathname, item.href) ? 'is-active' : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div
          className={`nav-backdrop${open ? ' show' : ''}`}
          aria-hidden
          onClick={() => setOpen(false)}
        />

        <div className="site-header-actions">
          {user ? (
            <div className="dropdown dropdown-end">
              <button type="button" tabIndex={0} className="btn btn-ghost btn-sm">
                {user.name || 'Account'} ▾
              </button>
              <ul className="menu dropdown-content bg-base-100 rounded-box z-1 w-52 p-2 shadow-sm">
                <li>
                  <Link href={dashboardHref(user.role)}>Dashboard</Link>
                </li>
                <li>
                  <LogoutButton />
                </li>
              </ul>
            </div>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                Login
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>
    </header>
  )
}