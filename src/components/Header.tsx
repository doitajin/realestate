'use client'

import Link from 'next/link'
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { LogoutButton } from '@/components/LogoutButton'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LocaleSwitcher } from '@/components/LocaleSwitcher'
import { getLocalizedPath } from '@/i18n/path'
import { avatarInitials } from '@/lib/avatar'
import Image from 'next/image'

type HeaderUser = { id: number | string; name?: string; role?: string; email?: string; avatarUrl?: string | null } | null

const ICONS: Record<string, string[]> = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5', 'M9.5 21v-6h5v6'],
  tag: ['M12.6 2.6a2 2 0 0 0-1.4-.6H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z', 'M7.5 7.5h.01'],
  building: ['M3 21h18', 'M6 21V7l6-4v18', 'M18 21V11l-6-4', 'M10 21v-5h4v5'],
  briefcase: ['M3 8h18v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2', 'M3 13h18'],
  pin: ['M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z', 'M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
  users: ['M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2', 'M12.5 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z', 'M17 4.6a3 3 0 0 1 0 5.8', 'M22 20v-2a4 4 0 0 0-3-3.9'],
  userPlus: ['M15 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M10.5 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z', 'M19 8v6', 'M22 11h-6'],
  grid: ['M4 4h7v7H4z', 'M13 4h7v4h-7z', 'M13 10h7v10h-7z', 'M4 13h7v7H4z'],
  user: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z'],
  heart: ['M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1z'],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10 21a2 2 0 0 0 4 0'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  close: ['M6 6l12 12M18 6L6 18'],
  menu: ['M4 7h16M4 12h16M4 17h16'],
  chevron: ['M9 6l6 6-6 6'],
  cms: ['M4 4h7v7H4z', 'M13 4h7v4h-7z', 'M13 10h7v10h-7z', 'M4 13h7v7H4z', 'M20 17l-3-3'],
}

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths = ICONS[name] ?? ICONS.tag
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  )
}

type NavItem = { href: string; label: string; icon: string; roles?: string[] }

/**
 * Public navigation. `roles` (when present) restricts the item to those user
 * roles; items without `roles` are always shown. Only logged-in users have a
 * role, so a role-restricted item is implicitly hidden from signed-out visitors.
 *
 * "Become an Agent" is gated to logged-in agents only: it is hidden from
 * signed-out visitors, customers, and admin / super_admin staff.
 */
function useNavItems(): NavItem[] {
  const t = useTranslations('nav')
  return [
    { href: '/properties', label: t('properties'), icon: 'home' },
    { href: '/projects', label: t('projects'), icon: 'building' },
    { href: '/developers', label: t('developers'), icon: 'briefcase' },
    { href: '/locations', label: t('locations'), icon: 'pin' },
    { href: '/agents', label: t('agents'), icon: 'users' },
    {
      href: '/become-an-agent',
      label: t('becomeAgent'),
      icon: 'userPlus',
      roles: ['agent'],
    },
  ]
}

const visibleNavItems = (items: NavItem[], role?: string) =>
  items.filter((item) => !item.roles || (role != null && item.roles.includes(role)))

const dashboardHref = (locale: string, role?: string) => {
  const base =
    role === 'super_admin' || role === 'admin'
      ? '/dashboard/admin'
      : role === 'agent'
        ? '/dashboard/agent'
        : '/dashboard/customer'
  return getLocalizedPath(locale, base)
}

const notificationHref = (locale: string, role?: string) => {
  const base =
    role === 'super_admin' || role === 'admin'
      ? '/dashboard/admin/notifications'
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
  const NAV = visibleNavItems(useNavItems(), user?.role)
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const hasLogo = Boolean(logoUrl || logoLightUrl || logoDarkUrl)

  const closeDrawer = useCallback(() => {
    setClosing(true)
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => {
      setOpen(false)
      setClosing(false)
    }, 200)
  }, [])

  const openDrawer = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setClosing(false)
    setOpen(true)
  }, [])

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1280) setOpen(false)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Close the drawer on route change (adjust state during render, not effect).
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    if (open) {
      setOpen(false)
      setClosing(false)
    }
  }

  // Body scroll lock + Escape to close.
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [open, closeDrawer])

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current)
    },
    [],
  )

  // Live unread-notification count for the bell badge.
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    if (!user) return
    let cancelled = false
    fetch('/api/notifications', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : []))
      .then((docs: any[]) => {
        if (cancelled) return
        const count = Array.isArray(docs) ? docs.filter((n) => !n.readAt).length : 0
        setUnread(count)
      })
      .catch(() => { })
    return () => {
      cancelled = true
    }
  }, [user])

  // The effect bails out when `user` becomes null, so `unread` keeps the last
  // signed-in user's count. Never render that for a signed-out header — or for
  // the next user, until their own count arrives.
  const unreadCount = user ? unread : 0

  const localize = (href: string) => getLocalizedPath(locale, href)
  const companyInitial = (companyName?.[0] || 'R').toUpperCase()
  const userInitials = avatarInitials(user?.name)

  // "Profile Settings" / "Favorites" are customer-facing; admins manage their
  // account from the Payload CMS, so both are disabled for admin / super_admin.
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
  type AccountLink = { href: string; label: string; icon: string; external?: boolean }
  const accountLinks: AccountLink[] = [
    { href: dashboardHref(locale, user?.role), label: tNav('dashboard'), icon: 'grid' },
    ...(isAdmin
      ? [{ href: '/admin', label: tNav('cms'), icon: 'cms', external: true }]
      : [
        { href: localize('/dashboard/profile'), label: tNav('profile'), icon: 'user' },
        { href: localize('/favorites'), label: tNav('favorites'), icon: 'heart' },
      ]),
  ]

  return (
    <>
      <header className="navbar site-header sticky top-0 z-50">
        {/* Brand */}
        <div className="navbar-start min-w-0">
          <Link
            href={localize('/')}
            className="site-header__logo btn btn-sm btn-ghost gap-2 normal-case px-1 sm:px-2 hover:bg-transparent max-w-full"
            onClick={() => setOpen(false)}
          >
            {hasLogo ? (
              <BrandLogo
                light={logoLightUrl}
                dark={logoDarkUrl}
                fallback={logoUrl}
                alt="Logo"
                width={128}
                height={32}
                className="w-auto object-contain"
              />
            ) : (
              <div className="w-8 h-8 shrink-0 rounded-lg bg-primary text-primary-content flex items-center justify-center font-bold shadow-sm">
                {companyInitial}
              </div>
            )}
            {!hasLogo ? <span className="site-header__wordmark">{companyName || 'Real Estate'}</span> : ''}
          </Link>
        </div>

        {/* Desktop navigation */}
        <div className="navbar-center hidden xl:flex min-w-0">
          <ul className="menu menu-horizontal px-1 gap-0.5 2xl:gap-1.5 text-sm whitespace-nowrap">
            {NAV.map((item) => {
              const href = localize(item.href)
              const active = isActive(pathname, href)
              return (
                <li key={item.href}>
                  <Link
                    href={href}
                    className={`px-2 2xl:px-3 ${active ? 'text-primary font-semibold' : 'text-base-content/80'}`}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>

        {/* Actions */}
        <div className="navbar-end gap-1 sm:gap-2 flex-nowrap">
          <div className="hidden lg:flex items-center gap-1 sm:gap-2">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>

          {user ? (
            <>
              {/* Notification Bell */}
              <Link
                href={notificationHref(locale, user.role)}
                className="btn btn-xs btn-circle text-base-content/70 hover:text-base-content relative"
                aria-label="Notifications"
                suppressHydrationWarning
              >
                <Icon name="bell" size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-content text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>

              {/* User Dropdown */}
              <div className="dropdown dropdown-end">
                <div tabIndex={0} role="button" className="btn btn-xs btn-circle avatar" suppressHydrationWarning>
                  <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-content">
                    {user?.avatarUrl ? (
                      <Image
                        src={user.avatarUrl}
                        alt={user.name ?? 'User'}
                        width={32}
                        height={32}
                        className="h-full w-full object-cover"
                        unoptimized
                      />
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
                  {accountLinks.map((l) =>
                    l.external ? (
                      <li key={l.href}>
                        <a href={l.href} target="_blank" rel="noreferrer" className="flex items-center gap-2">
                          <Icon name={l.icon} size={16} />
                          <span>{l.label}</span>
                          <span className="ml-auto opacity-50">↗</span>
                        </a>
                      </li>
                    ) : (
                      <li key={l.href}>
                        <Link href={l.href}>{l.label}</Link>
                      </li>
                    ),
                  )}
                  <li className="divider my-1" />
                  <li>
                    <LogoutButton />
                  </li>
                </ul>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2">
              <Link href={localize('/login')} className="btn btn-sm font-medium hidden sm:flex">
                {tNav('login')}
              </Link>
              <Link
                href={localize('/register')}
                className="btn btn-primary btn-sm px-3 sm:px-5 font-medium whitespace-nowrap"
              >
                {tNav('signup')}
              </Link>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="btn btn-ghost btn-circle btn-sm xl:hidden"
            aria-label="Toggle navigation"
            aria-expanded={open}
            aria-controls="mobile-nav-drawer"
            onClick={() => (open ? closeDrawer() : openDrawer())}
          >
            <Icon name={open ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </header>

      {/* Mobile / tablet navigation drawer */}
      {open && (
        <>
          <div
            className="nav-backdrop"
            data-closing={closing ? 'true' : 'false'}
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <nav
            id="mobile-nav-drawer"
            className="nav-drawer"
            data-closing={closing ? 'true' : 'false'}
            aria-label="Mobile navigation"
          >
            <div className="nav-drawer__head">
              <div className="nav-drawer__brand">
                {hasLogo ? (
                  <BrandLogo
                    light={logoLightUrl}
                    dark={logoDarkUrl}
                    fallback={logoUrl}
                    alt="Logo"
                    width={128}
                    height={32}
                    className="w-auto object-contain"
                  />
                ) : (
                  <span>{companyName || 'Real Estate'}</span>
                )}
              </div>
              <button
                type="button"
                className="btn btn-sm btn-circle btn-ghost"
                aria-label="Close navigation"
                onClick={closeDrawer}
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="nav-drawer__body">
              {user && (
                <div className="nav-drawer__user">
                  <div className="nav-drawer__avatar">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name ?? 'User'} className="h-full w-full object-cover" />
                    ) : (
                      <span>{userInitials}</span>
                    )}
                  </div>
                  <div className="nav-drawer__user-meta">
                    <span className="nav-drawer__user-name">{user.name || tNav('dashboard')}</span>
                    {user.email && <span className="nav-drawer__user-mail">{user.email}</span>}
                  </div>
                </div>
              )}

              <ul className="nav-drawer__list">
                {NAV.map((item) => {
                  const href = localize(item.href)
                  const active = isActive(pathname, href)
                  return (
                    <li key={item.href}>
                      <Link
                        href={href}
                        className="nav-drawer__link"
                        aria-current={active ? 'page' : undefined}
                        onClick={closeDrawer}
                      >
                        <span className="nav-drawer__icon">
                          <Icon name={item.icon} />
                        </span>
                        <span className="nav-drawer__label">{item.label}</span>
                        <span className="nav-drawer__chevron">
                          <Icon name="chevron" size={16} />
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>

              {user && (
                <>
                  <div className="nav-drawer__section-label">{tNav('dashboard')}</div>
                  <ul className="nav-drawer__list">
                    {accountLinks.map((l) => {
                      const active = !l.external && isActive(pathname, l.href)
                      return (
                        <li key={l.href}>
                          {l.external ? (
                            <a
                              href={l.href}
                              target="_blank"
                              rel="noreferrer"
                              className="nav-drawer__link"
                            >
                              <span className="nav-drawer__icon">
                                <Icon name={l.icon} />
                              </span>
                              <span className="nav-drawer__label">{l.label}</span>
                            </a>
                          ) : (
                            <Link
                              href={l.href}
                              className="nav-drawer__link"
                              aria-current={active ? 'page' : undefined}
                              onClick={closeDrawer}
                            >
                              <span className="nav-drawer__icon">
                                <Icon name={l.icon} />
                              </span>
                              <span className="nav-drawer__label">{l.label}</span>
                            </Link>
                          )}
                        </li>
                      )
                    })}
                    <li>
                      <Link
                        href={notificationHref(locale, user.role)}
                        className="nav-drawer__link"
                        onClick={closeDrawer}
                      >
                        <span className="nav-drawer__icon">
                          <Icon name="bell" />
                        </span>
                        <span className="nav-drawer__label">Notifications</span>
                        {unreadCount > 0 && (
                          <span className="badge badge-sm badge-primary ms-auto">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </Link>
                    </li>
                  </ul>
                </>
              )}
            </div>

            <div className="nav-drawer__foot">
              <div className="nav-drawer__prefs">
                <LocaleSwitcher />
                <ThemeToggle />
              </div>
              {user ? (
                <LogoutButton className="btn btn-outline btn-block rounded-xl font-medium btn-xs" />
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={localize('/login')}
                    className="btn btn-outline rounded-xl font-medium"
                    onClick={closeDrawer}
                  >
                    {tNav('login')}
                  </Link>
                  <Link
                    href={localize('/register')}
                    className="btn btn-primary rounded-xl font-medium"
                    onClick={closeDrawer}
                  >
                    {tNav('signup')}
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </>
      )}
    </>
  )
}
