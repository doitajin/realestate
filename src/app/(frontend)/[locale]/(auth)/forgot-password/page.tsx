'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { makeForgotPasswordSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { AuthShell } from '@/components/auth/AuthShell'
import { useTranslations } from 'next-intl'

const MailIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
)

export default function ForgotPasswordPage() {
  const t = useTranslations('auth')
  const tCommon = useTranslations('common')
  const tValidation = useTranslations('validation')
  const formRef = useRef<HTMLFormElement>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  const getValues = () => {
    const fd = new FormData(formRef.current!)
    return { email: (fd.get('email') as string) ?? '' }
  }
  const { err, validateAll, touch, revalidate, setServerError } = useInlineForm(
    makeForgotPasswordSchema(tValidation),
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
        if (data.field) setServerError(data.field, data.error ?? t('errorBody'))
        else setServerError('_', data?.message || t('errorBody'))
        return
      }
      setDone(true)
    } catch {
      setServerError('_', tCommon('tryAgain'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
        <div className="card-body gap-5">
          {done ? (
            <>
              <span className="flex size-14 items-center justify-center rounded-2xl bg-success/10 text-success">
                <MailIcon />
              </span>
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-semibold">{t('verifyEmailTitle')}</h1>
                <p className="text-base-content/70">
                  {t('verifyEmailBody')}
                </p>
              </div>
              <div role="status" className="alert alert-success alert-soft">
                <span>{t('verifyEmailBody')}</span>
              </div>
              <Link href="/login" className="btn btn-sm btn-primary w-full">
                ← {t('signInCta')}
              </Link>
            </>
          ) : (
            <>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <MailIcon />
              </span>
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-semibold">{t('forgotTitle')}</h1>
                <p className="text-base-content/70">
                  {t('forgotSubtitle')}
                </p>
              </div>

              {err('_') && (
                <div role="alert" className="alert alert-error alert-soft">
                  <span>{err('_')}</span>
                </div>
              )}

              <form ref={formRef} onSubmit={handleSubmit} noValidate>
                <fieldset className="fieldset">
                  <legend className="fieldset-legend">{t('email')} <span className="text-error">*</span></legend>
                  <label className={`input w-full ${err('email') ? 'input-error' : ''}`}>
                    <svg className="opacity-60" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder={t('emailPlaceholder')}
                      aria-invalid={!!err('email')}
                      onBlur={() => {
                        touch('email')
                        revalidate('email')
                      }}
                      onChange={() => revalidate('email')}
                    />
                  </label>
                  {err('email') && <p className="label text-error">{err('email')}</p>}
                </fieldset>

                <button type="submit" className="btn btn-sm btn-primary mt-5 w-full" disabled={loading}>
                  {loading && <span className="loading loading-spinner loading-sm" />}
                  {loading ? tCommon('loading') : t('sendResetLink')}
                </button>
              </form>

              <div className="divider">{t('orContinueWith', { defaultValue: 'or' })}</div>

              <p className="text-center text-sm text-base-content/70">
                {t('hasAccount')}{' '}
                <Link href="/login" className="link link-primary font-medium">
                  {t('signInCta')}
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </AuthShell>
  )
}