'use client'
import { useRef, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { makeResetPasswordSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { AuthShell } from '@/components/auth/AuthShell'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { useTranslations } from 'next-intl'

const LockIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="10" width="16" height="11" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
)

function ResetPasswordForm() {
  const t = useTranslations('auth')
  const tCommon = useTranslations('common')
  const tValidation = useTranslations('validation')
  const router = useRouter()
  const params = useSearchParams()
  const token = params.get('token') ?? ''
  const formRef = useRef<HTMLFormElement>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  const getValues = () => {
    const fd = new FormData(formRef.current!)
    return {
      token,
      password: (fd.get('password') as string) ?? '',
      confirm: (fd.get('confirm') as string) ?? '',
    }
  }
  const { err, validateAll, touch, revalidate, setServerError } = useInlineForm(
    makeResetPasswordSchema(tValidation),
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
        if (data.field) setServerError(data.field, data.error ?? t('errorBody'))
        else setServerError('_', data?.message || t('errorBody'))
        return
      }
      setDone(true)
      setTimeout(() => router.push('/login'), 2000)
    } catch {
      setServerError('_', tCommon('tryAgain'))
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <AuthShell>
        <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
          <div className="card-body gap-5">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-warning/10 text-warning text-xl">
              ⚠️
            </span>
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-semibold">{t('errorBody')}</h1>
              <p className="text-base-content/70">
                {t('forgotSubtitle')}
              </p>
            </div>
            <Link href="/forgot-password" className="btn btn-sm btn-primary w-full">
              {t('sendResetLink')}
            </Link>
            <p className="text-center text-sm text-base-content/70">
              {t('hasAccount')}{' '}
              <Link href="/login" className="link link-primary font-medium">
                {t('signInCta')}
              </Link>
            </p>
          </div>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
        <div className="card-body gap-5">
          {done ? (
            <>
              <span className="flex size-14 items-center justify-center rounded-2xl bg-success/10 text-success text-2xl">
                ✓
              </span>
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-semibold">{t('resetCta')}</h1>
                <p className="text-base-content/70">
                  {t('resetSubtitle')}
                </p>
              </div>
              <div role="status" className="alert alert-success alert-soft">
                <span>{t('resetCta')}</span>
              </div>
            </>
          ) : (
            <>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <LockIcon />
              </span>
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-semibold">{t('resetTitle')}</h1>
                <p className="text-base-content/70">
                  {t('resetSubtitle')}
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
                    <legend className="fieldset-legend">{t('newPassword')} <span className="text-error">*</span></legend>
                    <PasswordInput
                      name="password"
                      placeholder="8+ characters"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      aria-invalid={!!err('password')}
                      error={!!err('password')}
                      onBlur={() => {
                        touch('password')
                        revalidate('password')
                      }}
                      onChange={() => revalidate('password')}
                    />
                    {err('password') && <p className="label text-error">{err('password')}</p>}
                  </fieldset>

                  <fieldset className="fieldset">
                    <legend className="fieldset-legend">{t('confirmPassword')} <span className="text-error">*</span></legend>
                    <PasswordInput
                      name="confirm"
                      placeholder={t('newPassword')}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      aria-invalid={!!err('confirm')}
                      error={!!err('confirm')}
                      onBlur={() => {
                        touch('confirm')
                        revalidate('confirm')
                      }}
                      onChange={() => revalidate('confirm')}
                    />
                    {err('confirm') && <p className="label text-error">{err('confirm')}</p>}
                  </fieldset>
                </div>

                <button type="submit" className="btn btn-sm btn-primary mt-5 w-full" disabled={loading}>
                  {loading && <span className="loading loading-spinner loading-sm" />}
                  {loading ? tCommon('loading') : t('resetCta')}
                </button>
              </form>

              <p className="text-center text-sm text-base-content/70">
                <Link href="/login" className="link link-primary font-medium">
                  ← {t('backToLogin')}
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </AuthShell>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-6">
          <span className="loading loading-spinner loading-md" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  )
}