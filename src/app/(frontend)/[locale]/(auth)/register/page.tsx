'use client'
import { useState } from 'react'
import Link from 'next/link'
import { makeRegisterSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { AuthShell } from '@/components/auth/AuthShell'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { ConsentFields, emptyConsent, type ConsentValues } from '@/components/consent/ConsentFields'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'
import { hardNavigate } from '@/lib/sessionNav'
import { API_ERRORS } from '@/lib/apiErrors'

export default function RegisterPage() {
  const t = useTranslations('auth')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const tConsent = useTranslations('consent')
  const tValidation = useTranslations('validation')
  const locale = useLocale()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [consent, setConsent] = useState<ConsentValues>(emptyConsent)
  const [consentError, setConsentError] = useState<string | null>(null)

  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  })

  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    makeRegisterSchema(tValidation),
    () => values,
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const parsed = validateAll()
    // Oman PDPL Art. 5 — account creation needs explicit, verifiable consent.
    // Surfaced together with the field errors so it can never be masked by them.
    const consentMissing = !consent.privacyAccepted
    setConsentError(consentMissing ? tConsent('requiredError') : null)
    if (parsed.errors) {
      setError(tErrors('validation'))
      return
    }
    if (consentMissing) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // `locale` sets the account's `preferredLanguage`, which decides the
        // language of every email and notification this user will receive.
        body: JSON.stringify({ ...parsed.data, consent, locale }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (data?.field === 'privacyAccepted') {
          setConsentError(tConsent('requiredError'))
          setLoading(false)
          return
        }
        // The API returns a `code`, never prose — see `src/lib/apiErrors.ts`.
        // Prose would be English and this page renders on `/ar` too.
        if (data?.code === API_ERRORS.emailTaken) {
          setFieldError('email', tValidation('emailTaken'))
        } else {
          setError(t('errorBody'))
        }
        return
      }
      const loginRes = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: parsed.data.email, password: parsed.data.password }),
      })
      if (loginRes.ok) {
        // Full page load: the Router Cache still holds the signed-out layout
        // payload from this very page. See src/lib/sessionNav.ts.
        hardNavigate(getLocalizedPath(locale, '/dashboard'))
      } else {
        hardNavigate(getLocalizedPath(locale, '/login'))
      }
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
            <h1 className="font-display text-2xl font-semibold">{t('registerTitle')}</h1>
            <p className="text-base-content/70">
              {t('registerSubtitle')}
            </p>
          </div>

          {error && (
            <div role="alert" className="alert alert-error alert-soft">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <fieldset className="fieldset">
              <legend className="fieldset-legend">{t('name')} <span className="text-error">*</span></legend>
              <input
                name="name"
                className={`input w-full ${err('name') ? 'input-error' : ''}`}
                autoComplete="name"
                placeholder={t('namePlaceholder')}
                value={values.name}
                onChange={(e) => {
                  setValues((s) => ({ ...s, name: e.target.value }))
                  revalidate('name')
                }}
                onBlur={() => {
                  touch('name')
                  revalidate('name')
                }}
                aria-invalid={!!err('name')}
                required
              />
              {err('name') && <p className="label text-error">{err('name')}</p>}
            </fieldset>

            <fieldset className="fieldset">
              <legend className="fieldset-legend">{t('email')} <span className="text-error">*</span></legend>
              <input
                name="email"
                type="email"
                className={`input w-full ${err('email') ? 'input-error' : ''}`}
                autoComplete="email"
                placeholder={t('emailPlaceholder')}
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
              <legend className="fieldset-legend">{t('phone')} ({tCommon('optional')})</legend>
              <input
                name="phone"
                type="tel"
                className={`input w-full ${err('phone') ? 'input-error' : ''}`}
                autoComplete="tel"
                placeholder={t('phonePlaceholder')}
                value={values.phone}
                onChange={(e) => {
                  setValues((s) => ({ ...s, phone: e.target.value }))
                  revalidate('phone')
                }}
                onBlur={() => {
                  touch('phone')
                  revalidate('phone')
                }}
                aria-invalid={!!err('phone')}
              />
              {err('phone') && <p className="label text-error">{err('phone')}</p>}
            </fieldset>

            <fieldset className="fieldset">
              <legend className="fieldset-legend">{t('password')} <span className="text-error">*</span></legend>
              <PasswordInput
                name="password"
                autoComplete="new-password"
                placeholder={t('passwordRequirements')}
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

            <ConsentFields
              values={consent}
              onChange={(next) => {
                setConsent(next)
                if (next.privacyAccepted) setConsentError(null)
              }}
              error={consentError}
            />

            <button type="submit" className="btn btn-sm btn-primary w-full" disabled={loading}>
              {loading && <span className="loading loading-spinner loading-sm" />}
              {loading ? tCommon('loading') : t('signUpCta')}
            </button>
          </form>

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
