'use client'

import Link from 'next/link'
import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { LogoutButton } from '@/components/LogoutButton'

type HeaderUser = { id: number | string; name?: string; role?: string; email?: string } | null

const NAV = [
  { href: '/properties', label: 'Buy' },
  { href: '/properties?purpose=rent', label: 'Rent' },
  { href: '/projects', label: 'Projects' },
  { href: '/developers', label: 'Developers' },
  { href: '/locations', label: 'Locations' },
  { href: '/agents', label: 'Agents' },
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
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setOpen(false)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U'

  return (
    <header className="navbar bg-base-100/80 backdrop-blur-xl border-b border-base-200/60 sticky top-0 z-50 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.04)] transition-all duration-300 px-4 sm:px-8">
      <div className="navbar-start">
        <Link
          href="/"
          className="btn btn-ghost text-xl font-bold tracking-tight gap-2 px-2 hover:bg-transparent"
          onClick={() => setOpen(false)}
        >
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" className="h-8 w-auto object-contain" />
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-content flex items-center justify-center font-bold shadow-sm">
                {(companyName?.[0] || 'R').toUpperCase()}
              </div>
              <span className="font-extrabold tracking-tighter text-base-content text-lg">
                {companyName || 'Real Estate'}
              </span>
            </div>
          )}
        </Link>
      </div>

      <div className="navbar-center hidden lg:flex">
        <nav className="menu menu-horizontal px-1 gap-1.5" aria-label="Primary">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`transition-colors font-medium text-sm px-4 py-2 rounded-full ${
                  active
                    ? 'bg-primary/10 text-primary font-semibold shadow-xs'
                    : 'text-base-content/80 hover:text-base-content hover:bg-base-200/50'
                }`}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="navbar-end gap-3">
        {user ? (
          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <Link
              href="/dashboard/notifications"
              className="btn btn-ghost btn-circle btn-sm text-base-content/70 hover:text-base-content relative"
              aria-label="Notifications"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10 21a2 2 0 0 0 4 0" />
              </svg>
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary animate-pulse" />
            </Link>

            {/* User Dropdown */}
            <div className="dropdown dropdown-end">
              <button
                type="button"
                tabIndex={0}
                className="btn btn-ghost btn-sm gap-2 rounded-full pl-2 pr-3 border border-base-200 hover:border-primary/40 transition-all"
              >
                <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">
                  {userInitials}
                </div>
                <span className="hidden sm:inline font-medium text-sm truncate max-w-[100px]">
                  {user.name || 'Account'}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              <ul
                tabIndex={0}
                className="menu menu-sm dropdown-content bg-base-100 rounded-2xl z-[1] mt-3 w-56 p-2 shadow-xl border border-base-200/80 backdrop-blur-xl"
              >
                <li className="menu-title px-3 py-2 text-xs opacity-60">
                  {user.email || user.role || 'Signed in'}
                </li>
                <li>
                  <Link href={dashboardHref(user.role)} className="py-2.5 rounded-xl font-medium">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/profile" className="py-2.5 rounded-xl font-medium">
                    Profile Settings
                  </Link>
                </li>
                <li>
                  <Link href="/favorites" className="py-2.5 rounded-xl font-medium">
                    Saved Favorites
                  </Link>
                </li>
                <div className="divider my-1"></div>
                <li>
                  <div className="py-0 px-0 hover:bg-transparent">
                    <LogoutButton />
                  </div>
                </li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn btn-ghost btn-sm font-medium hidden sm:flex">
              Login
            </Link>
            <Link
              href="/register"
              className="btn btn-primary btn-sm rounded-full px-5 font-medium shadow-xs hover:shadow-md transition-all"
            >
              Sign up
            </Link>
          </div>
        )}

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="btn btn-ghost btn-circle lg:hidden"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Drawer/Menu Overlay */}
      {open && (
        <div className="absolute top-full left-0 w-full bg-base-100/95 backdrop-blur-2xl p-6 lg:hidden shadow-2xl border-t border-base-200/60 transition-all animate-in fade-in slide-in-from-top-2 duration-200">
          <nav className="flex flex-col gap-2">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`btn btn-ghost justify-start w-full text-base font-medium rounded-xl py-3 ${
                    active ? 'bg-primary/10 text-primary font-semibold' : ''
                  }`}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              )
            })}
            {!user && (
              <div className="flex flex-col gap-2 pt-4 border-t border-base-200">
                <Link
                  href="/login"
                  className="btn btn-outline btn-block rounded-xl font-medium"
                  onClick={() => setOpen(false)}
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="btn btn-primary btn-block rounded-xl font-medium"
                  onClick={() => setOpen(false)}
                >
                  Sign up
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
