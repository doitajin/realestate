'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { forgotPasswordSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { FormField } from '@/components/FormField'
import { InlineError } from '@/lib/useInlineForm'

const MailIcon = () => (
  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
)

export default function ForgotPasswordPage() {
  const formRef = useRef<HTMLFormElement>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  const getValues = () => {
    const fd = new FormData(formRef.current!)
    return { email: (fd.get('email') as string) ?? '' }
  }
  const { err, validateAll, touch, revalidate, setServerError } = useInlineForm(
    forgotPasswordSchema,
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    try {
      const res = await fetch('/api/users/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: parsed.data.email }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setServerError(data.field, data.error ?? 'Could not send reset email.')
        else setServerError('_', data?.message || 'Could not send reset email.')
        return
      }
      setDone(true)
    } catch {
      setServerError('_', 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-standalone">
      <div className="auth-standalone-card">
        <Link href="/" className="auth-logo" style={{ fontFamily: 'var(--font-display, var(--font-sans))', fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.03em', color: 'var(--text)', display: 'inline-flex', alignItems: 'center', gap: '0.15rem', marginBottom: '1.75rem', textDecoration: 'none' }}>
          RealEstate<span style={{ background: 'var(--primary)', color: '#fff', fontSize: '0.8em', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>.om</span>
        </Link>

        {done ? (
          <div>
            <div style={{ width: 56, height: 56, borderRadius: '14px', background: 'rgba(20, 99, 86, 0.1)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <MailIcon />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.35rem' }}>Check your email</h1>
            <p style={{ color: '#475569', fontSize: '0.92rem', lineHeight: 1.55, margin: '0 0 1.5rem' }}>
              If an account exists for that email address, a password reset link has been sent. Check your inbox (and spam folder).
            </p>
            <div className="form-alert success">
              Reset link sent successfully. The link expires in 60 minutes.
            </div>
            <Link href="/login" className="btn btn-ghost" style={{ width: '100%', height: '42px', marginTop: '0.5rem', justifyContent: 'center', textDecoration: 'none', fontWeight: 600 }}>
              ← Back to log in
            </Link>
          </div>
        ) : (
          <>
            <div style={{ width: 48, height: 48, borderRadius: '12px', background: 'rgba(20, 99, 86, 0.08)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.15rem' }}>
              <MailIcon />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.3rem' }}>Reset your password</h1>
            <p className="subtitle" style={{ color: '#475569', fontSize: '0.9rem', margin: '0 0 1.5rem', lineHeight: 1.45 }}>
              Enter your account email and we&apos;ll send a secure reset link.
            </p>

            <form ref={formRef} onSubmit={handleSubmit} noValidate>
              <FormField label="Email address" error={err('email')}>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={!!err('email')}
                  onBlur={() => { touch('email'); revalidate('email') }}
                  onChange={() => revalidate('email')}
                />
              </FormField>
              <InlineError message={err('_')} />
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? <span className="btn-spinner" /> : 'Send reset link'}
                </button>
              </div>
            </form>

            <div className="auth-divider">or</div>
            <p className="form-alt" style={{ marginTop: 0 }}>
              Remember your password? <Link href="/login">Log in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
