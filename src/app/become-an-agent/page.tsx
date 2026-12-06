'use client'

import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { usePortal } from '@/components/PortalProvider'

export default function BecomeAgentPage() {
  const { locale, showToast } = usePortal()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [agency, setAgency] = useState('')
  const [experienceYears, setExperienceYears] = useState('4')
  const [location, setLocation] = useState('Muscat')
  const [bio, setBio] = useState('')
  const [password, setPassword] = useState('')
  const [agreeToTerms, setAgreeToTerms] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/agent-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          licenseNumber,
          agency: agency || undefined,
          experienceYears: Number(experienceYears) || 0,
          location,
          bio,
          password: password || undefined,
          agreeToTerms,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit application')
        return
      }
      setSubmitted(true)
      showToast(
        locale === 'ar'
          ? 'تم إرسال طلبك للمراجعة من قبل الإدارة'
          : 'Agent application submitted for admin verification',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 sm:p-8">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--op-primary)]">
          <ShieldCheck className="h-4 w-4" />
          {locale === 'ar' ? 'بوابة التوظيف العقاري · المرسوم ٧٩/٢٠٢٥' : 'Advisory Onboarding · RD 79/2025'}
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-[var(--op-text)]">
          {locale === 'ar' ? 'التقدم كوسيط عقاري مرخص' : 'Apply as a Licensed Advisor'}
        </h1>
        <p className="mt-2 text-sm text-[var(--op-muted)]">
          {locale === 'ar'
            ? 'أدخل بيانات ترخيص الوساطة العقارية للمراجعة والاعتماد من قبل إدارة عقارات عُمان.'
            : 'Submit your MOHUP brokerage licence credentials and portfolio profile for admin approval.'}
        </p>

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {submitted ? (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-[var(--op-primary)]/30 bg-[#146356]/10 p-5 text-sm font-semibold text-[var(--op-primary)]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <div>
                {locale === 'ar'
                  ? 'طلبك قيد المراجعة في قائمة انتظار الإدارة.'
                  : 'Your application is queued in the Admin Onboarding queue.'}
              </div>
              <p className="mt-1 text-xs font-normal text-[var(--op-muted)]">
                {locale === 'ar'
                  ? 'بمجرد الاعتماد يمكنك تسجيل الدخول والبدء في نشر العقارات وإدارة العملاء.'
                  : 'Once approved by an administrator, your licensed advisor profile goes live and you can sign in to manage listings.'}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={locale === 'ar' ? 'الاسم الكامل' : 'Full Name *'}
                className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={locale === 'ar' ? 'البريد الإلكتروني للعمل' : 'Work Email *'}
                className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+968 9XXX XXXX *"
                className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
              />
              <input
                type="text"
                required
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="RD79-2026-XXXX *"
                className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 font-mono text-sm text-[var(--op-text)]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <input
                type="text"
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                placeholder={locale === 'ar' ? 'الجهة / المكتب (اختياري)' : 'Brokerage / Team'}
                className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
              />
              <input
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                placeholder={locale === 'ar' ? 'سنوات الخبرة' : 'Years Experience'}
                className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
              />
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={locale === 'ar' ? 'المحافظة / المنطقة' : 'Primary Area (e.g. Muscat)'}
                className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
              />
            </div>

            <textarea
              required
              minLength={10}
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                locale === 'ar'
                  ? 'نبذة مختصرة عن خبرتك في السوق العقاري العُماني...'
                  : 'Brief summary of your Omani real estate brokerage experience and ITC portfolio...'
              }
              className="w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] p-3 text-sm text-[var(--op-text)]"
            />

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
                {locale === 'ar'
                  ? 'كلمة مرور حساب الوسيط (لتفعيل الدخول فور الاعتماد)'
                  : 'Advisor Account Password (to sign in once approved)'}
              </label>
              <input
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={locale === 'ar' ? '٨ أحرف على الأقل' : 'Minimum 8 characters'}
                className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
              />
            </div>

            <label className="flex items-start gap-2 text-xs text-[var(--op-muted)]">
              <input
                type="checkbox"
                required
                checked={agreeToTerms}
                onChange={(e) => setAgreeToTerms(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                {locale === 'ar'
                  ? 'أقر بصحة بيانات الترخيص وأوافق على التحقق منها وفق المرسوم السلطاني ٧٩/٢٠٢٥.'
                  : 'I confirm my MOHUP licence credentials are accurate and consent to verification under RD 79/2025.'}
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[var(--op-primary)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--op-primary-dark)] disabled:opacity-60"
            >
              {submitting ? '...' : locale === 'ar' ? 'إرسال طلب الاعتماد' : 'Submit Onboarding Application'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
