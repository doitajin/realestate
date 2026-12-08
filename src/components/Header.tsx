'use client'

import Link from 'next/link'
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import {
  Bell,
  Briefcase,
  Building2,
  ChevronRight,
  ExternalLink,
  Heart,
  Home,
  LayoutDashboard,
  LayoutGrid,
  MapPin,
  Menu,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { LogoutButton } from '@/components/LogoutButton'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LocaleSwitcher } from '@/components/LocaleSwitcher'
import { getLocalizedPath } from '@/i18n/path'
import { avatarInitials } from '@/lib/avatar'

type HeaderUser = { id: number | string; name?: string; role?: string; email?: string; avatarUrl?: string | null } | null

type IconName =
  | 'home'
  | 'building'
  | 'briefcase'
  | 'pin'
  | 'users'
  | 'userPlus'
  | 'grid'
  | 'user'
  | 'heart'
  | 'bell'
  | 'cms'

function NavIcon({ name, size = 18 }: { name: IconName; size?: number }) {
  const props = { size, strokeWidth: 1.8, 'aria-hidden': true as const }
  switch (name) {
    case 'home':
      return <Home {...props} />
    case 'building':
      return <Building2 {...props} />
    case 'briefcase':
      return <Briefcase {...props} />
    case 'pin':
      return <MapPin {...props} />
    case 'users':
      return <Users {...props} />
    case 'userPlus':
      return <UserPlus {...props} />
    case 'grid':
      return <LayoutGrid {...props} />
    case 'user':
      return <User {...props} />
    case 'heart':
      return <Heart {...props} />
    case 'bell':
      return <Bell {...props} />
    case 'cms':
      return <LayoutDashboard {...props} />
  }
}

type NavItem = { href: string; label: string; icon: IconName; roles?: string[] }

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

const blurActive = () => {
  if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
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
  const menuBtnRef = useRef<HTMLButtonElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  const hasLogo = Boolean(logoUrl || logoLightUrl || logoDarkUrl)

  const closeDrawer = useCallback(() => {
    setClosing(true)
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => {
      setOpen(false)
      setClosing(false)
      if (window.innerWidth < 1024) {
        menuBtnRef.current?.focus()
      }
    }, 200)
  }, [])

  const openDrawer = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setClosing(false)
    setOpen(true)
  }, [])

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setOpen(false)
        setClosing(false)
      }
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

  // Body scroll lock + Escape to close + focus management.
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus()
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
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user])

  const unreadCount = user ? unread : 0

  const localize = (href: string) => getLocalizedPath(locale, href)
  const companyInitial = (companyName?.[0] || 'R').toUpperCase()
  const userInitials = avatarInitials(user?.name)

  // "Profile Settings" / "Favorites" are customer-facing; admins manage their
  // account from the Payload CMS, so both are disabled for admin / super_admin.
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
  type AccountLink = { href: string; label: string; icon: IconName; external?: boolean }
  const accountLinks: AccountLink[] = [
    { href: dashboardHref(locale, user?.role), label: tNav('dashboard'), icon: 'grid' },
    ...(isAdmin
      ? [{ href: '/admin', label: tNav('cms'), icon: 'cms' as const, external: true }]
      : [
          { href: localize('/dashboard/profile'), label: tNav('profile'), icon: 'user' as const },
          { href: localize('/favorites'), label: tNav('favorites'), icon: 'heart' as const },
        ]),
  ]

  return (
    <>
      <header className="site-header sticky top-0 z-50 w-full">
        <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-2 sm:gap-4 lg:gap-6 px-3 sm:px-6 lg:px-8">
          {/* Zone 1: Brand */}
          <div className="flex min-w-0 flex-1 lg:flex-none items-center">
            <Link
              href={localize('/')}
              className="site-header__logo inline-flex items-center gap-2 rounded-lg py-1 pe-1 sm:pe-2 max-w-full min-w-0 hover:opacity-90 transition-opacity"
              onClick={() => setOpen(false)}
            >
              {hasLogo ? (
                <BrandLogo
                  light={logoLightUrl}
                  dark={logoDarkUrl}
                  fallback={logoUrl}
                  alt={companyName || 'Logo'}
                  width={128}
                  height={32}
                  className="w-auto object-contain"
                />
              ) : (
                <>
                  <span className="w-8 h-8 shrink-0 rounded-lg bg-primary text-primary-content flex items-center justify-center font-bold shadow-sm">
                    {companyInitial}
                  </span>
                  <span className="site-header__wordmark">{companyName || 'Real Estate'}</span>
                </>
              )}
            </Link>
          </div>

          {/* Zone 2: Desktop navigation (1024px+) */}
          <nav aria-label="Main navigation" className="hidden lg:flex flex-1 items-center justify-center min-w-0">
            <ul className="flex items-center gap-0.5 xl:gap-1.5">
              {NAV.map((item) => {
                const href = localize(item.href)
                const active = isActive(pathname, href)
                return (
                  <li key={item.href} className="shrink-0">
                    <Link
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className={`relative inline-flex items-center whitespace-nowrap rounded-lg px-2.5 xl:px-3.5 py-2 text-sm transition-colors ${
                        active
                          ? 'text-primary font-semibold after:absolute after:inset-x-2.5 xl:after:inset-x-3.5 after:bottom-1 after:h-0.5 after:rounded-full after:bg-primary'
                          : 'font-medium text-base-content/80 hover:text-base-content hover:bg-base-200/60'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          {/* Zone 3: Actions & Mobile Drawer Toggle */}
          <div className="flex items-center justify-end gap-1 sm:gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1">
              <LocaleSwitcher />
              <ThemeToggle />
            </div>

            {user ? (
              <>
                {/* Notification Bell */}
                <Link
                  href={notificationHref(locale, user.role)}
                  className="btn btn-ghost btn-circle h-10 w-10 min-h-0 text-base-content/75 hover:text-base-content relative shrink-0"
                  aria-label="Notifications"
                  suppressHydrationWarning
                >
                  <Bell className="h-[19px] w-[19px]" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 end-1 min-w-[17px] h-[17px] px-1 rounded-full bg-primary text-primary-content text-[10px] font-bold leading-none flex items-center justify-center tabular-nums">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                {/* User Dropdown */}
                <div className="dropdown dropdown-end shrink-0">
                  <button
                    type="button"
                    tabIndex={0}
                    aria-label="Account menu"
                    className="btn btn-ghost btn-circle h-10 w-10 min-h-0 p-0 avatar"
                    suppressHydrationWarning
                  >
                    <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-content ring-1 ring-base-300">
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
                    </span>
                  </button>
                  <ul
                    tabIndex={-1}
                    className="menu menu-sm dropdown-content bg-base-100 rounded-xl z-[60] mt-2 w-60 max-w-[calc(100vw-1.5rem)] p-2 shadow-lg border border-base-200"
                  >
                    <li className="menu-title px-3 py-2 text-xs opacity-65 truncate">
                      {user.email || user.role || 'Signed in'}
                    </li>
                    {accountLinks.map((l) =>
                      l.external ? (
                        <li key={l.href}>
                          <a
                            href={l.href}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-2.5 rounded-lg py-2"
                            onClick={blurActive}
                          >
                            <NavIcon name={l.icon} size={16} />
                            <span className="flex-1 truncate">{l.label}</span>
                            <ExternalLink className="h-3.5 w-3.5 opacity-50 shrink-0" aria-hidden="true" />
                          </a>
                        </li>
                      ) : (
                        <li key={l.href}>
                          <Link
                            href={l.href}
                            className="flex items-center gap-2.5 rounded-lg py-2"
                            onClick={blurActive}
                          >
                            <NavIcon name={l.icon} size={16} />
                            <span className="truncate">{l.label}</span>
                          </Link>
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
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  href={localize('/login')}
                  className="btn btn-ghost btn-sm h-9 min-h-0 px-3 font-medium whitespace-nowrap hidden sm:inline-flex"
                >
                  {tNav('login')}
                </Link>
                <Link
                  href={localize('/register')}
                  className="btn btn-primary btn-sm h-9 min-h-0 px-3 sm:px-4 font-medium whitespace-nowrap shrink-0"
                >
                  {tNav('signup')}
                </Link>
              </div>
            )}

            {/* Mobile / Tablet Menu Toggle (< 1024px) */}
            <button
              ref={menuBtnRef}
              type="button"
              className="btn btn-ghost btn-circle h-10 w-10 min-h-0 lg:hidden shrink-0"
              aria-label="Toggle navigation"
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              onClick={() => (open ? closeDrawer() : openDrawer())}
            >
              {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / tablet navigation drawer (< 1024px) */}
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
                    alt={companyName || 'Logo'}
                    width={128}
                    height={32}
                    className="w-auto object-contain"
                  />
                ) : (
                  <span>{companyName || 'Real Estate'}</span>
                )}
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="btn btn-ghost btn-circle h-10 w-10 min-h-0 shrink-0"
                aria-label="Close navigation"
                onClick={closeDrawer}
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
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
                          <NavIcon name={item.icon} />
                        </span>
                        <span className="nav-drawer__label">{item.label}</span>
                        <span className="nav-drawer__chevron">
                          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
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
                              onClick={closeDrawer}
                            >
                              <span className="nav-drawer__icon">
                                <NavIcon name={l.icon} />
                              </span>
                              <span className="nav-drawer__label">{l.label}</span>
                              <span className="nav-drawer__chevron">
                                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                              </span>
                            </a>
                          ) : (
                            <Link
                              href={l.href}
                              className="nav-drawer__link"
                              aria-current={active ? 'page' : undefined}
                              onClick={closeDrawer}
                            >
                              <span className="nav-drawer__icon">
                                <NavIcon name={l.icon} />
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
                          <NavIcon name="bell" />
                        </span>
                        <span className="nav-drawer__label">Notifications</span>
                        {unreadCount > 0 && (
                          <span className="badge badge-sm badge-primary ms-auto tabular-nums">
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
                <LocaleSwitcher variant="segmented" />
                <ThemeToggle className="h-10 w-10" />
              </div>
              {user ? (
                <LogoutButton className="btn btn-outline btn-block rounded-xl font-medium btn-sm h-10" />
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={localize('/login')}
                    className="btn btn-outline rounded-xl font-medium h-10 min-h-0"
                    onClick={closeDrawer}
                  >
                    {tNav('login')}
                  </Link>
                  <Link
                    href={localize('/register')}
                    className="btn btn-primary rounded-xl font-medium h-10 min-h-0"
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
