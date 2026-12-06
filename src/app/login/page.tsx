'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { KeyRound, Lock, ShieldAlert, ShieldCheck, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { usePortal } from '@/components/PortalProvider'

export default function LoginPage() {
  const router = useRouter()
  const { locale, adminClaimRequired, refreshAuth, showToast } = usePortal()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // First-run admin claim form
  const [claimName, setClaimName] = useState('')
  const [claimPassword, setClaimPassword] = useState('')
  const [claimSubmitting, setClaimSubmitting] = useState(false)

  // MFA challenge step after password verification
  const [mfaStep, setMfaStep] = useState(false)
  const [mfaCode, setMfaCode] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = (await res.json()) as {
        error?: string
        user?: { role: string }
        mfaRequired?: boolean
      }
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to sign in')
        return
      }
      await refreshAuth()
      if (data.mfaRequired) {
        setMfaStep(true)
        showToast(
          locale === 'ar' ? 'أدخل رمز التحقق الثنائي للمتابعة' : 'Enter your 6-digit authenticator code',
          'info',
        )
        return
      }
      showToast(locale === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Signed in successfully')
      const role = data.user?.role
      if (role === 'admin' || role === 'super_admin') {
        router.push('/dashboard/admin')
      } else if (role === 'agent') {
        router.push('/dashboard/agent')
      } else {
        router.push('/dashboard/customer')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', code: mfaCode }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setErrorMsg(data.error || 'Invalid authenticator code')
        return
      }
      await refreshAuth()
      showToast(locale === 'ar' ? 'تم التحقق بنجاح' : 'MFA verified')
      router.push('/dashboard/admin')
    } finally {
      setSubmitting(false)
    }
  }

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setClaimSubmitting(true)
    try {
      const res = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: claimName.trim() || undefined,
          password: claimPassword,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not claim admin credentials')
        return
      }
      await refreshAuth()
      showToast(
        locale === 'ar' ? 'تم تعيين كلمة مرور المدير الأول بنجاح' : 'Administrator credentials configured',
      )
      router.push('/dashboard/admin')
    } finally {
      setClaimSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 md:grid-cols-12">
        <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 sm:p-8 md:col-span-7">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--op-primary)]">
            <Lock className="h-3.5 w-3.5" />
            {locale === 'ar' ? 'تسجيل دخول آمن' : 'Authenticated Access'}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--op-text)]">
            {mfaStep
              ? locale === 'ar'
                ? 'التحقق الثنائي (TOTP)'
                : 'Two-Factor Verification'
              : locale === 'ar'
                ? 'تسجيل الدخول إلى عقارات عُمان'
                : 'Sign in to Oman Property'}
          </h1>
          <p className="mt-2 text-sm text-[var(--op-muted)]">
            {mfaStep
              ? locale === 'ar'
                ? 'أدخل الرمز المكون من ٦ أرقام من تطبيق المصادقة.'
                : 'Enter the 6-digit code from your authenticator app to unlock staff controls.'
              : locale === 'ar'
                ? 'ادخل إلى بوابة العميل أو نظام الوسيط أو لوحة الإدارة عبر جلسات محمية.'
                : 'Access your customer portal, licensed advisor CRM, or admin console via encrypted session cookies.'}
          </p>

          {errorMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mfaStep ? (
            <form onSubmit={handleVerifyMfa} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
                  {locale === 'ar' ? 'رمز المصادقة (6 أرقام)' : '6-Digit Authenticator Code'}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="000000"
                  className="h-12 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 font-mono text-lg tracking-widest text-[var(--op-text)]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[var(--op-primary)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--op-primary-dark)] disabled:opacity-60"
              >
                {submitting ? '...' : locale === 'ar' ? 'تأكيد الرمز' : 'Verify & Unlock Console'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
                  {locale === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--op-text)]">
                  {locale === 'ar' ? 'كلمة المرور' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[var(--op-primary)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--op-primary-dark)] disabled:opacity-60"
              >
                {submitting ? '...' : locale === 'ar' ? 'تسجيل الدخول' : 'Sign in'}
              </button>
            </form>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--op-border)] pt-5 text-xs text-[var(--op-muted)]">
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--op-primary)] hover:underline"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {locale === 'ar' ? 'إنشاء حساب عميل جديد' : 'Create a customer account'}
            </Link>
            <Link href="/become-an-agent" className="font-semibold hover:text-[var(--op-primary)]">
              {locale === 'ar' ? 'التقدم كوسيط مرخص' : 'Apply as a Licensed Advisor'}
            </Link>
          </div>
        </div>

        <div className="space-y-5 md:col-span-5">
          {adminClaimRequired && (
            <div className="rounded-2xl border border-[#c6a664]/50 bg-[var(--op-surface)] p-6">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--op-gold)]">
                <KeyRound className="h-4 w-4" />
                {locale === 'ar' ? 'إعداد المدير الأول' : 'First-Run Admin Setup'}
              </div>
              <h2 className="mt-2 text-lg font-bold text-[var(--op-text)]">
                {locale === 'ar' ? 'تعيين بيانات مدير النظام' : 'Claim Super Admin Credentials'}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--op-muted)]">
                {locale === 'ar'
                  ? 'هذا الخيار متاح لمرة واحدة فقط لتعيين كلمة مرور حساب المشرف العام.'
                  : 'Available once on a fresh installation to set the primary Super Admin password without default passcodes.'}
              </p>
              <form onSubmit={handleClaimAdmin} className="mt-4 space-y-3">
                <input
                  type="text"
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  placeholder={locale === 'ar' ? 'اسم المدير (اختياري)' : 'Administrator Name (optional)'}
                  className="h-10 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs text-[var(--op-text)]"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={claimPassword}
                  onChange={(e) => setClaimPassword(e.target.value)}
                  placeholder={locale === 'ar' ? 'كلمة مرور قوية (٨ أحرف على الأقل)' : 'Strong password (8+ chars)'}
                  className="h-10 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs text-[var(--op-text)]"
                />
                <button
                  type="submit"
                  disabled={claimSubmitting}
                  className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-[#c6a664] dark:text-slate-950"
                >
                  {claimSubmitting
                    ? '...'
                    : locale === 'ar'
                      ? 'اعتماد كلمة مرور المدير'
                      : 'Claim Super Admin Access'}
                </button>
              </form>
            </div>
          )}

          <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--op-primary)]">
              <ShieldCheck className="h-4 w-4" />
              {locale === 'ar' ? 'أمن البوابة والخصوصية' : 'Session & PDPL Safeguards'}
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[var(--op-muted)]">
              <li>
                {locale === 'ar'
                  ? 'يتم تشفير كلمات المرور بخوارزمية scrypt وتُحفظ الجلسات في ملفات تعريف ارتباط موقعة HttpOnly.'
                  : 'Passwords are salted and hashed with scrypt; sessions run in signed HttpOnly cookies.'}
              </li>
              <li>
                {locale === 'ar'
                  ? 'تدعم حسابات الإدارة التحقق الثنائي (TOTP) وموافقة الإدارة على انضمام الوسطاء.'
                  : 'Admin accounts support RFC 6238 TOTP MFA and staff approval queues.'}
              </li>
              <li>
                {locale === 'ar'
                  ? 'يمكن للعملاء تصدير بياناتهم أو طلب المسح الكامل وفق قانون حماية البيانات العُماني.'
                  : 'Customers can export their full PDPL dossier or request instant anonymization.'}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
