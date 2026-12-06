'use client'

import Link from 'next/link'
import { usePortal } from '@/components/PortalProvider'

export default function AboutPage() {
  const { locale, t } = usePortal()
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 sm:p-10">
        <h1 className="text-3xl font-extrabold text-[var(--op-text)]">{t.footer.about}</h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--op-muted)]">
          {locale === 'ar'
            ? 'عقارات عُمان هي بوابة عقارية متكاملة تدير مخزونها ومستشاريها المرخصين مباشرة في مسقط وصلالة وجبل سيفة.'
            : 'Oman Property is a single-company real estate portal for the Sultanate of Oman, managing verified inventory, in-house licensed advisors, private viewings, and end-to-end client care across Muscat, Jebel Sifah, and Salalah.'}
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/properties" className="rounded-xl bg-[#146356] px-5 py-2.5 text-sm font-semibold text-white">
            {t.nav.properties}
          </Link>
          <Link href="/agents" className="rounded-xl border border-[var(--op-border)] px-5 py-2.5 text-sm font-semibold">
            {t.nav.agents}
          </Link>
        </div>
      </div>
    </div>
  )
}
