'use client'
import { useRef, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { resetPasswordSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'
import { FormField } from '@/components/FormField'

const LockIcon = () => (
  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="10" width="16" height="11" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
)

function ResetPasswordForm() {
  const router = useRouter()
  const params = useSearchParams()
  const token = params.get('token') ?? ''
  const formRef = useRef<HTMLFormElement>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)

  const getValues = () => {
    const fd = new FormData(formRef.current!)
    return {
      token,
      password: (fd.get('password') as string) ?? '',
      confirm: (fd.get('confirm') as string) ?? '',
    }
  }
  const { err, validateAll, touch, revalidate, setServerError } = useInlineForm(
    resetPasswordSchema,
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    try {
      const res = await fetch('/api/users/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: parsed.data.password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setServerError(data.field, data.error ?? 'Could not reset password.')
        else setServerError('_', data?.message || 'Could not reset password.')
        return
      }
      setDone(true)
      setTimeout(() => router.push('/login'), 2000)
    } catch {
      setServerError('_', 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="auth-standalone">
        <div className="auth-standalone-card">
          <Link href="/" style={{ fontFamily: 'var(--font-display, var(--font-sans))', fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.03em', color: 'var(--text)', display: 'inline-flex', alignItems: 'center', gap: '0.15rem', marginBottom: '1.75rem', textDecoration: 'none' }}>
            RealEstate<span style={{ background: 'var(--primary)', color: '#fff', fontSize: '0.8em', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>.om</span>
          </Link>
          <div style={{ width: 48, height: 48, borderRadius: '12px', background: '#fff3cd', color: '#856404', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.15rem', fontSize: '1.5rem' }}>
            ⚠️
          </div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.3rem' }}>Invalid reset link</h1>
          <p style={{ color: '#475569', fontSize: '0.9rem', margin: '0 0 1.5rem', lineHeight: 1.45 }}>
            This reset link is missing or has expired. Please request a new one.
          </p>
          <Link href="/forgot-password" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 46, fontWeight: 700, textDecoration: 'none', borderRadius: '6px', background: 'var(--primary)', color: '#fff' }}>
            Request new reset link
          </Link>
          <p className="form-alt" style={{ marginTop: '1rem' }}>
            Remember your password? <Link href="/login">Log in</Link>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-standalone">
      <div className="auth-standalone-card">
        <Link href="/" style={{ fontFamily: 'var(--font-display, var(--font-sans))', fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.03em', color: 'var(--text)', display: 'inline-flex', alignItems: 'center', gap: '0.15rem', marginBottom: '1.75rem', textDecoration: 'none' }}>
          RealEstate<span style={{ background: 'var(--primary)', color: '#fff', fontSize: '0.8em', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>.om</span>
        </Link>

        {done ? (
          <div>
            <div style={{ width: 56, height: 56, borderRadius: '14px', background: 'rgba(22, 101, 52, 0.1)', color: '#166534', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', fontSize: '1.75rem' }}>
              ✓
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.35rem' }}>Password updated!</h1>
            <p style={{ color: '#475569', fontSize: '0.92rem', lineHeight: 1.55, margin: '0 0 1.5rem' }}>
              Your password has been updated successfully. Redirecting you to log in…
            </p>
            <div className="form-alert success">
              Password changed. Redirecting to login page…
            </div>
          </div>
        ) : (
          <>
            <div style={{ width: 48, height: 48, borderRadius: '12px', background: 'rgba(20, 99, 86, 0.08)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.15rem' }}>
              <LockIcon />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.3rem' }}>Choose new password</h1>
            <p style={{ color: '#475569', fontSize: '0.9rem', margin: '0 0 1.5rem', lineHeight: 1.45 }}>
              Enter a strong new password to secure your account.
            </p>

            <form ref={formRef} onSubmit={handleSubmit} noValidate>
              <FormField label="New password" error={err('password')}>
                <div className="field-input-wrap">
                  <input
                    name="password"
                    type={showPw ? 'text' : 'password'}
                    className="has-trail"
                    autoComplete="new-password"
                    placeholder="8+ characters"
                    required
                    minLength={8}
                    aria-invalid={!!err('password')}
                    onBlur={() => { touch('password'); revalidate('password') }}
                    onChange={() => revalidate('password')}
                  />
                  <button
                    type="button"
                    className="field-toggle"
                    onClick={() => setShowPw(s => !s)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    aria-pressed={showPw}
                  >
                    {showPw ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-2.4 3.4M6.6 6.6A18 18 0 0 0 2 11s3.5 7 10 7a9 9 0 0 0 3.4-.66" /><path d="m3 3 18 18" /></svg>
                    )}
                  </button>
                </div>
              </FormField>

              <FormField label="Confirm new password" error={err('confirm')}>
                <input
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat your new password"
                  required
                  minLength={8}
                  aria-invalid={!!err('confirm')}
                  onBlur={() => { touch('confirm'); revalidate('confirm') }}
                  onChange={() => revalidate('confirm')}
                />
              </FormField>

              <InlineError message={err('_')} />
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? <span className="btn-spinner" /> : 'Update password'}
                </button>
              </div>
            </form>

            <p className="form-alt" style={{ marginTop: '1rem' }}>
              <Link href="/login">← Back to log in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="auth-standalone">
        <div className="auth-standalone-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '200px', color: '#64748b' }}>
          Loading…
        </div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  )
}
