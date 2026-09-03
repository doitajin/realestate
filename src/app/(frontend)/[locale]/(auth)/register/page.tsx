'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { registerSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { AuthShell } from '@/components/auth/AuthShell'
import { AuthBrandPanel } from '@/components/auth/AuthBrandPanel'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { BRAND_NAME } from '@/lib/brand'
import { useTranslations } from 'next-intl'

export default function RegisterPage() {
  const t = useTranslations('auth')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  })

  const { err, validateAll, touch, revalidate } = useInlineForm(registerSchema, () => values)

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
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.message || t('errorBody'))
        return
      }
      const loginRes = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: parsed.data.email, password: parsed.data.password }),
      })
      if (loginRes.ok) {
        router.push('/dashboard')
        router.refresh()
      } else {
        router.push('/login')
      }
    } catch {
      setError(tCommon('tryAgain'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      brand={
        <AuthBrandPanel
          eyebrow={t('signUpCta')}
          title={`${t('signUpCta')} — ${BRAND_NAME}`}
          description={t('registerSubtitle')}
          bullets={[
            tCommon('save'),
            t('verifyEmailBody', { defaultValue: 'Enquire with vetted agents directly' }),
            tCommon('viewAll'),
          ]}
        />
      }
    >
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

          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <fieldset className="fieldset">
                <legend className="fieldset-legend">{t('name')}</legend>
                <label className={`input w-full ${err('name') ? 'input-error' : ''}`}>
                  <input
                    name="name"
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
                </label>
                {err('name') && <p className="label text-error">{err('name')}</p>}
              </fieldset>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">{t('email')}</legend>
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
                </label>
                {err('email') && <p className="label text-error">{err('email')}</p>}
              </fieldset>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">{t('phone')} ({tCommon('optional')})</legend>
                <label className={`input w-full ${err('phone') ? 'input-error' : ''}`}>
                  <input
                    name="phone"
                    type="tel"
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
                </label>
                {err('phone') && <p className="label text-error">{err('phone')}</p>}
              </fieldset>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">{t('password')}</legend>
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
            </div>

            <button type="submit" className="btn btn-primary mt-5 w-full" disabled={loading}>
              {loading && <span className="loading loading-spinner loading-sm" />}
              {loading ? tCommon('loading') : t('signUpCta')}
            </button>
          </form>

          <div className="divider">{t('orContinueWith', { defaultValue: 'or' })}</div>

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