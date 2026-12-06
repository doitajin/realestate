'use client'

import Link from 'next/link'
import { CheckCircle2, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { usePortal } from '@/components/PortalProvider'

export default function ContactPage() {
  const { locale, showToast, t } = usePortal()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [consent, setConsent] = useState(true)
  const [refCode, setRefCode] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        guestName: name,
        guestEmail: email,
        guestPhone: phone,
        preferredContactMethod: 'whatsapp',
        message,
        consentAccepted: consent,
      }),
    })
    if (res.ok) {
      const data = (await res.json()) as { enquiry: { reference: string } }
      setRefCode(data.enquiry.reference)
      setName('')
      setEmail('')
      setPhone('')
      setMessage('')
      showToast(t.property.enquirySuccess.replace('{ref}', data.enquiry.reference))
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[var(--op-text)]">{t.footer.contact}</h1>
      <p className="mt-2 text-sm text-[var(--op-muted)]">
        {locale === 'ar'
          ? 'تواصل مع مكتبنا في مسقط أو أرسل استفسارك مباشرة.'
          : 'Connect with our Muscat advisory desk or submit a direct enquiry.'}
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-5">
        <div className="space-y-4 rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 md:col-span-2">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 text-[var(--op-primary)]" />
            <div>
              <div className="text-sm font-bold text-[var(--op-text)]">Muscat Headquarters</div>
              <div className="text-xs text-[var(--op-muted)]">Al Mouj Marina Promenade, Muscat, Sultanate of Oman</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-5 w-5 text-[var(--op-primary)]" />
            <div>
              <div className="text-sm font-bold text-[var(--op-text)]">Advisory Desk</div>
              <div className="text-xs text-[var(--op-muted)]" dir="ltr">+968 2400 1000</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-[var(--op-primary)]" />
            <div>
              <div className="text-sm font-bold text-[var(--op-text)]">Email</div>
              <div className="text-xs text-[var(--op-muted)]">advisory@omanproperty.om</div>
            </div>
          </div>
          <div className="flex items-start gap-3 border-t border-[var(--op-border)] pt-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-[var(--op-primary)]" />
            <div className="text-xs text-[var(--op-muted)]">
              Licensed single-company inventory under Oman Royal Decree 79/2025.
              <Link href="/privacy" className="ms-1 text-[var(--op-primary)] underline">
                Privacy Notice
              </Link>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 md:col-span-3"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.property.fullName}
              className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.property.email}
              className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm"
            />
          </div>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.property.phone}
            className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm"
          />
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t.property.message}
            className="w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] p-3 text-sm"
          />
          <label className="flex items-start gap-2 text-xs text-[var(--op-muted)]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>{t.property.consentLabel}</span>
          </label>
          <button
            type="submit"
            className="rounded-xl bg-[#146356] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0f4d42]"
          >
            {t.property.sendEnquiryBtn}
          </button>
          {refCode && (
            <div className="flex items-center gap-2 rounded-xl bg-[#146356]/10 p-3 text-xs font-semibold text-[var(--op-primary)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{t.property.enquirySuccess.replace('{ref}', refCode)}</span>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
