'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Globe, Heart, LayoutDashboard, LogOut, Menu, Moon, Sun, X } from 'lucide-react'
import { useState } from 'react'
import { pick } from '@/lib/format'
import { usePortal } from './PortalProvider'

export function Header() {
  const pathname = usePathname()
  const { locale, toggleLocale, theme, toggleTheme, activeUser, favoriteIds, logout, t } = usePortal()
  const [mobileOpen, setMobileOpen] = useState(false)

  const links = [
    { href: '/properties', label: t.nav.properties },
    { href: '/projects', label: t.nav.projects },
    { href: '/developers', label: t.nav.developers },
    { href: '/locations', label: t.nav.locations },
    { href: '/agents', label: t.nav.agents },
  ]

  const dashboardHref =
    activeUser?.role === 'agent'
      ? '/dashboard/agent'
      : activeUser?.role === 'admin' || activeUser?.role === 'super_admin'
        ? '/dashboard/admin'
        : '/dashboard/customer'

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--op-border)] bg-[var(--op-surface)]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="whitespace-nowrap shrink-0 text-base font-bold tracking-tight text-[var(--op-text)]">
          {t.brandName}
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap shrink-0 text-sm font-medium transition-colors ${
                  active
                    ? 'text-[var(--op-primary)] underline underline-offset-8'
                    : 'text-[var(--op-muted)] hover:text-[var(--op-text)]'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label="Switch language"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--op-border)] px-2.5 text-xs font-medium text-[var(--op-text)] transition hover:border-[var(--op-primary)]"
          >
            <Globe className="h-4 w-4 text-[var(--op-primary)]" />
            <span>{locale === 'en' ? 'العربية' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--op-border)] text-[var(--op-text)] transition hover:border-[var(--op-primary)]"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {activeUser && (
            <Link
              href="/favorites"
              aria-label={t.nav.favorites}
              className="relative hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--op-border)] text-[var(--op-text)] transition hover:border-[var(--op-primary)] sm:inline-flex"
            >
              <Heart className="h-4 w-4" />
              {favoriteIds.length > 0 && (
                <span className="tabular-nums absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#146356] px-1 text-[10px] font-bold text-white">
                  {favoriteIds.length}
                </span>
              )}
            </Link>
          )}

          {activeUser ? (
            <>
              <Link
                href={dashboardHref}
                className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#146356] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0f4d42] sm:inline-flex"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="max-w-[110px] truncate">{pick(activeUser.name, locale).split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label={t.nav.logout}
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--op-border)] text-[var(--op-muted)] hover:text-[var(--op-text)] lg:inline-flex"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden shrink-0 whitespace-nowrap rounded-lg bg-[#146356] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0f4d42] sm:inline-flex"
            >
              {t.nav.login}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--op-border)] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--op-border)] bg-[var(--op-surface)] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--op-text)] hover:bg-[var(--op-bg)]"
              >
                {link.label}
              </Link>
            ))}
            {activeUser ? (
              <>
                <Link
                  href="/favorites"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--op-text)] hover:bg-[var(--op-bg)]"
                >
                  {t.nav.favorites} ({favoriteIds.length})
                </Link>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--op-primary)] hover:bg-[var(--op-bg)]"
                >
                  {t.nav.dashboard}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    void logout()
                  }}
                  className="rounded-lg px-3 py-2 text-start text-sm font-medium text-rose-600 hover:bg-[var(--op-bg)]"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="mt-1 rounded-lg bg-[#146356] px-3 py-2 text-center text-sm font-semibold text-white"
              >
                {t.nav.login}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
