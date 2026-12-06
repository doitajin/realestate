'use client'

import { usePortal } from '@/components/PortalProvider'

export default function TermsPage() {
  const { locale, t } = usePortal()
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 sm:p-10">
        <h1 className="text-3xl font-extrabold text-[var(--op-text)]">{t.footer.terms}</h1>
        <p className="mt-4 text-sm leading-relaxed text-[var(--op-muted)]">
          {locale === 'ar'
            ? 'تخضع جميع الإعلانات العقارية ومعاملات الوساطة في هذه البوابة لأنظمة وزارة الإسكان والتخطيط العمراني في سلطنة عُمان.'
            : 'All property listings, off-plan disclosures, and advisory services published on Oman Property are subject to Ministry of Housing and Urban Planning (MOHUP) regulations and Royal Decree 79/2025 in the Sultanate of Oman.'}
        </p>
      </div>
    </div>
  )
}
