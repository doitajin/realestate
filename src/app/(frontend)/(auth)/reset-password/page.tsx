'use client'
import { useRef, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { resetPasswordSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'

const LockIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
      <div className="flex min-h-screen items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-6 inline-flex items-center gap-0.5 font-display text-xl font-semibold tracking-tight">
            RealEstate<span className="text-primary opacity-70">.om</span>
          </Link>
          <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
            <div className="card-body gap-5">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-warning/10 text-warning text-xl">
                ⚠️
              </span>
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-semibold">Invalid reset link</h1>
                <p className="text-base-content/70">
                  This reset link is missing or has expired. Please request a new one.
                </p>
              </div>
              <Link href="/forgot-password" className="btn btn-primary w-full">
                Request new reset link
              </Link>
              <p className="text-center text-sm text-base-content/70">
                Remember your password?{' '}
                <Link href="/login" className="link link-primary font-medium">
                  Log in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 inline-flex items-center gap-0.5 font-display text-xl font-semibold tracking-tight">
          RealEstate<span className="text-primary opacity-70">.om</span>
        </Link>
        <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
          <div className="card-body gap-5">
            {done ? (
              <>
                <span className="flex size-14 items-center justify-center rounded-2xl bg-success/10 text-success text-2xl">
                  ✓
                </span>
                <div className="space-y-1">
                  <h1 className="font-display text-2xl font-semibold">Password updated!</h1>
                  <p className="text-base-content/70">
                    Your password has been updated successfully. Redirecting you to log in…
                  </p>
                </div>
                <div role="status" className="alert alert-success alert-soft">
                  <span>Password changed. Redirecting to login page…</span>
                </div>
              </>
            ) : (
              <>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <LockIcon />
                </span>
                <div className="space-y-1">
                  <h1 className="font-display text-2xl font-semibold">Choose new password</h1>
                  <p className="text-base-content/70">
                    Enter a strong new password to secure your account.
                  </p>
                </div>

                {err('_') && (
                  <div role="alert" className="alert alert-error alert-soft">
                    <span>{err('_')}</span>
                  </div>
                )}

                <form ref={formRef} onSubmit={handleSubmit} noValidate>
                  <div className="grid grid-cols-1 gap-4">
                    <fieldset className="fieldset">
                      <legend className="fieldset-legend">New password</legend>
                      <label className={`input w-full ${err('password') ? 'input-error' : ''}`}>
                        <input
                          name="password"
                          type={showPw ? 'text' : 'password'}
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
                          className="btn btn-ghost btn-sm btn-square opacity-70"
                          onClick={() => setShowPw((s) => !s)}
                          aria-label={showPw ? 'Hide password' : 'Show password'}
                          aria-pressed={showPw}
                        >
                          {showPw ? (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
                          ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-2.4 3.4M6.6 6.6A18 18 0 0 0 2 11s3.5 7 10 7a9 0 0 0 3.4-.66" /><path d="m3 3 18 18" /></svg>
                          )}
                        </button>
                      </label>
                      {err('password') && <p className="label text-error">{err('password')}</p>}
                    </fieldset>

                    <fieldset className="fieldset">
                      <legend className="fieldset-legend">Confirm new password</legend>
                      <label className={`input w-full ${err('confirm') ? 'input-error' : ''}`}>
                        <input
                          name="confirm"
                          type={showPw ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Repeat your new password"
                          required
                          minLength={8}
                          aria-invalid={!!err('confirm')}
                          onBlur={() => { touch('confirm'); revalidate('confirm') }}
                          onChange={() => revalidate('confirm')}
                        />
                      </label>
                      {err('confirm') && <p className="label text-error">{err('confirm')}</p>}
                    </fieldset>
                  </div>

                  <button type="submit" className="btn btn-primary mt-5 w-full" disabled={loading}>
                    {loading && <span className="loading loading-spinner loading-sm" />}
                    {loading ? 'Updating…' : 'Update password'}
                  </button>
                </form>

                <p className="text-center text-sm text-base-content/70">
                  <Link href="/login" className="link link-primary font-medium">
                    ← Back to log in
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center p-6">
        <span className="loading loading-spinner loading-md" />
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  )
}
