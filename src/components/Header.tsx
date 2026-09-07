'use client'

import Link from 'next/link'
import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { LogoutButton } from '@/components/LogoutButton'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LocaleSwitcher } from '@/components/LocaleSwitcher'
import { getLocalizedPath } from '@/i18n/path'
import { avatarInitials } from '@/lib/avatar'

type HeaderUser = { id: number | string; name?: string; role?: string; email?: string; avatarUrl?: string | null } | null

function useNavItems() {
  const t = useTranslations('nav')
  return [
    { href: '/properties', label: t('buy') },
    { href: '/properties?purpose=rent', label: t('rent') },
    { href: '/projects', label: t('projects') },
    { href: '/developers', label: t('developers') },
    { href: '/locations', label: t('locations') },
    { href: '/agents', label: t('agents') },
    { href: '/become-an-agent', label: t('becomeAgent') },
  ]
}

const dashboardHref = (locale: string, role?: string) => {
  const base =
    role === 'super_admin' || role === 'admin'
      ? '/admin'
      : role === 'agent'
        ? '/dashboard/agent'
        : '/dashboard/customer'
  return getLocalizedPath(locale, base)
}

const notificationHref = (locale: string, role?: string) => {
  const base =
    role === 'super_admin' || role === 'admin'
      ? '/dashboard/admin/notification-templates'
      : role === 'agent'
        ? '/dashboard/agent/notifications'
        : '/dashboard/customer/notifications'
  return getLocalizedPath(locale, base)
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
  logoLightUrl,
  logoDarkUrl,
  companyName,
}: {
  user: HeaderUser
  logoUrl?: string | null
  logoLightUrl?: string | null
  logoDarkUrl?: string | null
  companyName?: string | null
}) => {
  const pathname = usePathname()
  const locale = useLocale()
  const tNav = useTranslations('nav')
  const NAV = useNavItems()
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
  const userInitials = avatarInitials(user?.name)

  const localize = (href: string) => getLocalizedPath(locale, href)

  return (
    <header className="navbar bg-base-100 border-b border-base-200 shadow-sm sticky top-0 z-50 px-4 sm:px-8">
      {/* Brand */}
      <div className="navbar-start">
        <Link
          href={localize('/')}
          className="btn btn-sm text-xl gap-2 normal-case px-2 hover:bg-transparent"
          onClick={() => setOpen(false)}
        >
          {logoUrl || logoLightUrl || logoDarkUrl ? (
            <BrandLogo
              light={logoLightUrl}
              dark={logoDarkUrl}
              fallback={logoUrl}
              alt="Logo"
              width={128}
              height={32}
              className="h-8 w-auto object-contain"
            />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-content flex items-center justify-center font-bold shadow-sm">
              {companyInitial}
            </div>
          )}
          {!logoUrl && !logoLightUrl && !logoDarkUrl ? (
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
            const href = localize(item.href)
            const active = isActive(pathname, href)
            return (
              <li key={item.href}>
                <Link
                  href={href}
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
        <LocaleSwitcher />
        <ThemeToggle />

        {user ? (
          <>
            {/* Notification Bell */}
            <Link
              href={notificationHref(locale, user.role)}
              className="btn btn-sm btn-circle text-base-content/70 hover:text-base-content relative"
              aria-label="Notifications"
              suppressHydrationWarning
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
                 className="btn btn-sm btn-circle avatar"
                 suppressHydrationWarning
               >
                <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-content">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name ?? 'User'} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-xs font-semibold">{userInitials}</span>
                  )}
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
                  <Link href={dashboardHref(locale, user.role)}>{tNav('dashboard')}</Link>
                </li>
                <li>
                  <Link href={localize('/dashboard/profile')}>{tNav('profile')}</Link>
                </li>
                <li>
                  <Link href={localize('/favorites')}>{tNav('favorites')}</Link>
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
            <Link href={localize('/login')} className="btn btn-sm font-medium hidden sm:flex">
              {tNav('login')}
            </Link>
            <Link
              href={localize('/register')}
              className="btn btn-primary btn-sm px-5 font-medium shadow-xs hover:shadow-md transition-all"
            >
              {tNav('signup')}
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
        <div className="absolute top-full inset-x-0 w-full bg-base-100/95 backdrop-blur-2xl p-6 lg:hidden shadow-2xl border-t border-base-200/60">
          <ul className="menu gap-2">
            {NAV.map((item) => {
              const href = localize(item.href)
              const active = isActive(pathname, href)
              return (
                <li key={item.href}>
                  <Link
                    href={href}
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
                  <Link href={localize('/login')} className="btn btn-outline btn-block rounded-xl font-medium">
                    {tNav('login')}
                  </Link>
                </li>
                <li className="mt-1">
                  <Link href={localize('/register')} className="btn btn-primary btn-block rounded-xl font-medium">
                    {tNav('signup')}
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
