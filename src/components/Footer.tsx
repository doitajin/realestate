'use client'

import Link from 'next/link'
import { usePortal } from './PortalProvider'

export function Footer() {
  const { t } = usePortal()

  return (
    <footer className="border-t border-[var(--op-border)] bg-[var(--op-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-2.5 font-bold">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#146356] text-sm font-bold text-white">
                O
              </span>
              <span className="text-base text-[var(--op-primary)]">{t.brandName}</span>
            </Link>
            <p className="text-sm leading-relaxed text-[var(--op-muted)]">{t.footer.aboutDesc}</p>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold tracking-wider text-[var(--op-muted)]">
              {t.footer.discover}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/properties?purpose=sale" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.hero.forSale}
                </Link>
              </li>
              <li>
                <Link href="/properties?purpose=rent" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.hero.forRent}
                </Link>
              </li>
              <li>
                <Link href="/projects" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.nav.projects}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold tracking-wider text-[var(--op-muted)]">
              {t.footer.explore}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/developers" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.nav.developers}
                </Link>
              </li>
              <li>
                <Link href="/locations" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.nav.locations}
                </Link>
              </li>
              <li>
                <Link href="/agents" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.nav.agents}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold tracking-wider text-[var(--op-muted)]">
              {t.footer.advisory}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/about" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.footer.about}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.footer.contact}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-[var(--op-text)] hover:text-[var(--op-primary)]">
                  {t.footer.terms}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--op-border)] pt-6 text-xs text-[var(--op-muted)] sm:flex-row sm:items-center">
          <span>{t.footer.copyright}</span>
          <span>Muscat · Sultanate of Oman · PDPL (RD 6/2022)</span>
        </div>
      </div>
    </footer>
  )
}
