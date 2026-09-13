'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { loginSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { AuthShell } from '@/components/auth/AuthShell'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { useTranslations } from 'next-intl'

export default function LoginPage() {
  const t = useTranslations('auth')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [values, setValues] = useState({ email: '', password: '' })

  const { err, validateAll, touch, revalidate } = useInlineForm(loginSchema, () => values)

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
      router.push('/dashboard')
      router.refresh()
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
