'use client'

import Link from 'next/link'
import { Download, ShieldCheck } from 'lucide-react'
import { usePortal } from '@/components/PortalProvider'

export default function PrivacyPage() {
  const { locale, activeUser } = usePortal()

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-lg bg-[#146356]/10 px-3 py-1 text-xs font-semibold text-[var(--op-primary)]">
          <ShieldCheck className="h-4 w-4" />
          Oman Personal Data Protection Law (RD 6/2022)
        </div>
        <h1 className="mt-4 text-3xl font-extrabold text-[var(--op-text)]">
          {locale === 'ar' ? 'إشعار الخصوصية وحماية البيانات الشخصية' : 'Privacy Notice & PDPL Governance'}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--op-muted)]">
          Oman Property acts as the data controller for enquiries, viewing bookings, saved searches, and account profiles processed across our Sultanate of Oman real estate portal.
        </p>

        <div className="mt-8 space-y-6 text-sm text-[var(--op-text)]">
          <section>
            <h2 className="text-base font-bold">1. Controller & Data Protection Officer (DPO)</h2>
            <p className="mt-1 text-[var(--op-muted)]">
              Oman Property LLC · Al Mouj Marina Promenade, Muscat · DPO Contact: dpo@omanproperty.om
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold">2. Lawful Basis & Consent Records</h2>
            <p className="mt-1 text-[var(--op-muted)]">
              Every registration, enquiry, and marketing preference is logged as an immutable consent record specifying purpose, timestamp, and policy version.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold">3. Data Subject Rights & MTCIT Escalation</h2>
            <p className="mt-1 text-[var(--op-muted)]">
              You have the right to access, correct, export (portability), or request erasure of your personal records within the statutory 45-day DSR window, or escalate to the Ministry of Transport, Communications and Information Technology (MTCIT).
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-[var(--op-border)] pt-6">
          {activeUser ? (
            <>
              <a
                href="/api/dashboard?export=true"
                className="inline-flex items-center gap-2 rounded-xl bg-[#146356] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f4d42]"
              >
                <Download className="h-4 w-4" />
                Export My Data (JSON)
              </a>
              <Link
                href="/dashboard/customer"
                className="rounded-xl border border-[var(--op-border)] px-4 py-2.5 text-sm font-semibold text-[var(--op-text)]"
              >
                Open Customer Portal
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-[#146356] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f4d42]"
            >
              Sign in to Export or Erase Personal Data
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
