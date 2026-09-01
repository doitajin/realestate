'use client'

import Link from 'next/link'
import Image from 'next/image'
import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { LogoutButton } from '@/components/LogoutButton'
import { ThemeToggle } from '@/components/ThemeToggle'

type HeaderUser = { id: number | string; name?: string; role?: string; email?: string } | null

const NAV = [
  { href: '/properties', label: 'Buy' },
  { href: '/properties?purpose=rent', label: 'Rent' },
  { href: '/projects', label: 'Projects' },
  { href: '/developers', label: 'Developers' },
  { href: '/locations', label: 'Locations' },
  { href: '/agents', label: 'Agents' },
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

  const companyInitial = (companyName?.[0] || 'R').toUpperCase()
  const userInitials = user?.name
    ? user.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
    : 'U'

  return (
    <header className="navbar bg-base-100 border-b border-base-200 shadow-sm sticky top-0 z-50 px-4 sm:px-8">
      {/* Brand */}
      <div className="navbar-start">
        <Link
          href="/"
          className="btn btn-sm text-xl gap-2 normal-case px-2 hover:bg-transparent"
          onClick={() => setOpen(false)}
        >
          {logoUrl ? (
            <Image src={logoUrl} alt="Logo" width={128} height={32} className="h-8 w-auto object-contain" />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-content flex items-center justify-center font-bold shadow-sm">
              {companyInitial}
            </div>
          )}
          {!logoUrl ? (
            <span className="font-extrabold tracking-tighter text-base-content text-lg">
              {companyName || 'Real Estate'}
            </span>
          ) : ''}
        </Link>
      </div>

      {/* Desktop navigation */}
      <div className="navbar-center hidden lg:flex">
        <ul className="menu menu-horizontal px-1 gap-1.5">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={active ? 'text-primary font-semibold' : 'text-base-content/80'}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Actions */}
      <div className="navbar-end gap-2">
        <ThemeToggle />

        {user ? (
          <>
            {/* Notification Bell */}
            <Link
              href="/dashboard/notifications"
              className="btn btn-sm btn-circle text-base-content/70 hover:text-base-content relative"
              aria-label="Notifications"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10 21a2 2 0 0 0 4 0" />
              </svg>
              <span className="absolute top-1 right-1 w-2 h-2 bg-primary animate-pulse" />
            </Link>

            {/* User Dropdown */}
            <div className="dropdown dropdown-end">
              <div
                tabIndex={0}
                role="button"
                className="btn btn-sm btn-circle avatar placeholder"
              >
                <div className="w-9 bg-primary text-primary-content">
                  <span>{userInitials}</span>
                </div>
              </div>
              <ul
                tabIndex={-1}
                className="menu menu-sm dropdown-content bg-base-100 rounded-box z-1 mt-3 w-56 p-2 shadow"
              >
                <li className="menu-title px-3 py-2 text-xs opacity-60">
                  {user.email || user.role || 'Signed in'}
                </li>
                <li>
                  <Link href={dashboardHref(user.role)}>Dashboard</Link>
                </li>
                <li>
                  <Link href="/dashboard/profile">Profile Settings</Link>
                </li>
                <li>
                  <Link href="/favorites">Saved Favorites</Link>
                </li>
                <li className="divider my-1" />
                <li>
                  <LogoutButton />
                </li>
              </ul>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn btn-sm font-medium hidden sm:flex">
              Login
            </Link>
            <Link
              href="/register"
              className="btn btn-primary btn-sm px-5 font-medium shadow-xs hover:shadow-md transition-all"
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

      {/* Mobile drawer overlay */}
      {open && (
        <div className="absolute top-full left-0 w-full bg-base-100/95 backdrop-blur-2xl p-6 lg:hidden shadow-2xl border-t border-base-200/60">
          <ul className="menu gap-2">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={active ? 'bg-primary/10 text-primary font-semibold' : ''}
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
            {!user && (
              <>
                <li className="mt-2">
                  <Link href="/login" className="btn btn-outline btn-block rounded-xl font-medium">
                    Login
                  </Link>
                </li>
                <li className="mt-1">
                  <Link href="/register" className="btn btn-primary btn-block rounded-xl font-medium">
                    Sign up
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      )}
    </header>
  )
}
