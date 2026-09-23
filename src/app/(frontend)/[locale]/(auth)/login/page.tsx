'use client'
import { useState } from 'react'
import Link from 'next/link'
import { makeLoginSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { AuthShell } from '@/components/auth/AuthShell'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'
import { currentRedirectTarget, hardNavigate } from '@/lib/sessionNav'

export default function LoginPage() {
  const t = useTranslations('auth')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const tValidation = useTranslations('validation')
  const locale = useLocale()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [values, setValues] = useState({ email: '', password: '' })

  const { err, validateAll, touch, revalidate } = useInlineForm(makeLoginSchema(tValidation), () => values)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const parsed = validateAll()
    if (parsed.errors) {
      setError(tErrors('validation'))
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(parsed.data),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.message || t('errorBody', { defaultValue: 'Invalid email or password' }))
        return
      }
      // Full page load: a soft navigation would render the *previous* session's
      // header from the Router Cache. See src/lib/sessionNav.ts.
      // `?redirect=` is set by FavoriteButton / ReviewSection / ReviewForm;
      // it used to be dropped, so those CTAs always dumped users on /dashboard.
      hardNavigate(
        currentRedirectTarget() ?? getLocalizedPath(locale, '/dashboard'),
      )
    } catch {
      setError(tCommon('tryAgain'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
        <div className="card-body gap-5">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold">{t('loginTitle')}</h1>
            <p className="text-base-content/70">
              {t('loginSubtitle')}
            </p>
          </div>

          {error && (
            <div role="alert" className="alert alert-error alert-soft">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <fieldset className="fieldset">
              <legend className="fieldset-legend">{t('email')} <span className="text-error">*</span></legend>
              <input
                name="email"
                type="email"
                className={`input w-full ${err('email') ? 'input-error' : ''}`}
                placeholder={t('emailPlaceholder')}
                autoComplete="email"
                value={values.email}
                onChange={(e) => {
                  setValues((s) => ({ ...s, email: e.target.value }))
                  revalidate('email')
                }}
                onBlur={() => {
                  touch('email')
                  revalidate('email')
                }}
                aria-invalid={!!err('email')}
                required
              />
              {err('email') && <p className="label text-error">{err('email')}</p>}
            </fieldset>

            <fieldset className="fieldset">
              <legend className="fieldset-legend">{t('password')} <span className="text-error">*</span></legend>
              <PasswordInput
                name="password"
                placeholder="••••••••"
                autoComplete="current-password"
                value={values.password}
                onChange={(e) => {
                  setValues((s) => ({ ...s, password: e.target.value }))
                  revalidate('password')
                }}
                onBlur={() => {
                  touch('password')
                  revalidate('password')
                }}
                aria-invalid={!!err('password')}
                error={!!err('password')}
                required
              />
              {err('password') && <p className="label text-error">{err('password')}</p>}
            </fieldset>

            <button type="submit" className="btn btn-sm btn-primary w-full" disabled={loading}>
              {loading && <span className="loading loading-spinner loading-sm" />}
              {loading ? tCommon('loading') : t('signInCta')}
            </button>
          </form>

          <div className="space-y-1 text-center text-sm">
            <p className="text-base-content/70">
              {t('noAccount')}{' '}
              <Link href="/register" className="link link-primary font-medium">
                {t('signUpCta')}
              </Link>
            </p>
            <p>
              <Link href="/forgot-password" className="link link-primary">
                {t('forgot')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </AuthShell>
  )
}
