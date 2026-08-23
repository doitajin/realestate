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
    <header className="navbar bg-base-100/80 backdrop-blur-md sticky top-0 z-50 shadow-sm">
      <div className="navbar-start">
        <Link href="/" className="btn btn-ghost text-xl" onClick={() => setOpen(false)}>
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Site logo"
              className="h-8 w-auto object-contain"
            />
          ) : (
            companyName || 'Real Estate'
          )}
        </Link>
      </div>

      <div className="navbar-center hidden lg:flex">
        <nav className="menu menu-horizontal px-1 gap-2" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${isActive(pathname, item.href) ? 'bg-base-200' : ''} btn btn-ghost btn-sm`}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="navbar-end gap-2">
        {user ? (
          <div className="dropdown dropdown-end">
            <button type="button" tabIndex={0} className="btn btn-ghost btn-sm">
              {user.name || 'Account'} ▾
            </button>
            <ul tabIndex={0} className="menu menu-sm dropdown-content bg-base-100 rounded-box z-[1] mt-3 w-52 p-2 shadow">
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
        <button
          type="button"
          className="btn btn-ghost lg:hidden"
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
      
      {/* Mobile nav drawer content - simplified for now */}
      {open && (
        <div className="absolute top-full left-0 w-full bg-base-100 p-4 lg:hidden shadow-lg border-t border-base-200">
           <nav className="menu flex flex-col gap-2">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`${isActive(pathname, item.href) ? 'bg-base-200' : ''} btn btn-ghost justify-start`}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}