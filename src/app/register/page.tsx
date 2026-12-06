'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShieldAlert, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { usePortal } from '@/components/PortalProvider'

export default function RegisterPage() {
  const router = useRouter()
  const { locale, refreshAuth, showToast } = usePortal()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [privacyAccepted, setPrivacyAccepted] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone: phone || undefined,
          password,
          preferredLanguage: locale,
          privacyAccepted,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setErrorMsg(data.error || 'Registration failed')
        return
      }
      await refreshAuth()
      showToast(locale === 'ar' ? 'تم إنشاء حسابك بنجاح' : 'Account created and signed in')
      router.push('/dashboard/customer')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 sm:p-8">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--op-primary)]">
          <UserPlus className="h-3.5 w-3.5" />
          {locale === 'ar' ? 'بوابة العملاء' : 'Customer Registration'}
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-[var(--op-text)]">
          {locale === 'ar' ? 'إنشاء حساب في عقارات عُمان' : 'Create your Oman Property account'}
        </h1>
        <p className="mt-2 text-sm text-[var(--op-muted)]">
          {locale === 'ar'
            ? 'احفظ عقاراتك المفضلة، وتابع المعاينات الخاصة، وتلقّ تنبيهات البحث الفورية.'
            : 'Save favourite listings, book private viewings, and receive matching saved-search alerts.'}
        </p>

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
              {locale === 'ar' ? 'الاسم الكامل' : 'Full Name'} *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={locale === 'ar' ? 'نادية المسكري' : 'Nadia Al Maskari'}
              className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
              {locale === 'ar' ? 'البريد الإلكتروني' : 'Email Address'} *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
              {locale === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+968 9XXX XXXX"
              className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
              {locale === 'ar' ? 'كلمة المرور (٨ أحرف على الأقل)' : 'Password (min 8 characters)'} *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-[var(--op-muted)]">
            <input
              type="checkbox"
              required
              checked={privacyAccepted}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              {locale === 'ar'
                ? 'أوافق على سياسة الخصوصية وحماية البيانات الشخصية في سلطنة عُمان (المرسوم السلطاني ٦/٢٠٢٢).'
                : 'I consent to Oman Property processing my registration under the Oman PDPL Privacy Notice (RD 6/2022).'}
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[var(--op-primary)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--op-primary-dark)] disabled:opacity-60"
          >
            {submitting ? '...' : locale === 'ar' ? 'إنشاء الحساب' : 'Create Account'}
          </button>
        </form>

        <div className="mt-5 border-t border-[var(--op-border)] pt-4 text-center text-xs text-[var(--op-muted)]">
          {locale === 'ar' ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}
          <Link href="/login" className="font-semibold text-[var(--op-primary)] hover:underline">
            {locale === 'ar' ? 'تسجيل الدخول' : 'Sign in'}
          </Link>
        </div>
      </div>
    </div>
  )
}
