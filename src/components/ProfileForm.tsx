'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { profileSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'
import { FormField } from '@/components/FormField'
import { FormGrid } from '@/components/FormGrid'
import { useTranslations } from 'next-intl'

type Initial = {
  name: string
  email: string
  phone: string
  preferredLanguage: string
  emailVerified: boolean
  buyRentPreference: string
  budgetMin: number | null
  budgetMax: number | null
  preferredLocations: string[]
  currencyCode?: string
}

export const ProfileForm = ({
  initial,
  currencyCode = 'OMR',
  showPropertyPreferences,
}: {
  initial: Initial
  currencyCode?: string
  /** Only meaningful for customers (house-hunting prefs). Hidden on agent profiles. */
  showPropertyPreferences?: boolean
}) => {
  const t = useTranslations('profile')
  const tAuth = useTranslations('auth')
  const tCommon = useTranslations('common')
  const showPrefs = showPropertyPreferences !== false
  const router = useRouter()
  const [name, setName] = useState(initial.name)
  const [phone, setPhone] = useState(initial.phone)
  const [preferredLanguage, setPreferredLanguage] = useState(initial.preferredLanguage)
  const [buyRentPreference, setBuyRentPreference] = useState(initial.buyRentPreference)
  const [budgetMin, setBudgetMin] = useState(initial.budgetMin?.toString() ?? '')
  const [budgetMax, setBudgetMax] = useState(initial.budgetMax?.toString() ?? '')
  const [preferredLocations, setPreferredLocations] = useState(
    (initial.preferredLocations ?? []).join(', '),
  )
  const [password, setPassword] = useState('')
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [resendError, setResendError] = useState('')

  const getValues = () => {
    const base = { name, phone, preferredLanguage, password }
    if (!showPrefs) return base
    return {
      ...base,
      buyRentPreference,
      budgetMin: budgetMin === '' ? null : budgetMin,
      budgetMax: budgetMax === '' ? null : budgetMax,
      preferredLocations: preferredLocations
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    }
  }
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    profileSchema,
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    setSuccess(false)
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)

    const body = {
      ...parsed.data,
      budgetMin: parsed.data.budgetMin ?? null,
      budgetMax: parsed.data.budgetMax ?? null,
    }

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setFieldError(data.field, data.error ?? t('couldNotUpdate'))
        else setServerError(data?.error || t('couldNotUpdate'))
        return
      }
      setSuccess(true)
      setPassword('')
      router.refresh()
    } catch {
      setServerError(t('genericError'))
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResendState('sending')
    setResendError('')
    try {
      const res = await fetch('/api/auth/resend-verification', { method: 'POST' })
      if (res.ok) {
        setResendState('sent')
      } else {
        const data = await res.json().catch(() => ({}))
        setResendError(data?.error || t('couldNotResend'))
        setResendState('error')
      }
    } catch {
      setResendError(t('genericError'))
      setResendState('error')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-2xl" noValidate>
      <FormField label={t('name')} error={err('name')}>
        <input
          className="input input-bordered"
          value={name}
          maxLength={120}
          aria-invalid={!!err('name')}
          onBlur={() => { touch('name'); revalidate('name') }}
          onChange={(e) => { setName(e.target.value); revalidate('name') }}
        />
      </FormField>
      <FormField label={t('email')}>
        <input className="input input-bordered" value={initial.email} disabled />
        {initial.emailVerified ? (
          <span className="text-success text-xs mt-1 block">{t('verified')}</span>
        ) : (
          <span className="text-warning text-xs mt-1 flex items-center gap-2 block">
            {t('notVerified')}
            <button
              type="button"
              className="link link-primary text-xs"
              onClick={handleResend}
              disabled={resendState === 'sending'}
            >
              {resendState === 'sending' ? t('sending') : t('resendVerification')}
            </button>
          </span>
        )}
        {resendState === 'sent' && <span className="text-success text-xs mt-1 block">{t('verificationEmailSent')}</span>}
        {resendState === 'error' && <span className="text-error text-xs mt-1 block">{resendError}</span>}
      </FormField>
      <FormField label={t('phone')} error={err('phone')}>
        <input
          className="input input-bordered"
          value={phone}
          aria-invalid={!!err('phone')}
          onBlur={() => { touch('phone'); revalidate('phone') }}
          onChange={(e) => { setPhone(e.target.value); revalidate('phone') }}
        />
      </FormField>
      <FormField label={t('preferredLanguage')}>
        <select
          className="select select-bordered"
          value={preferredLanguage}
          onChange={(e) => setPreferredLanguage(e.target.value)}
        >
          <option value="en">{t('english')}</option>
          <option value="ar">{t('arabic')}</option>
        </select>
      </FormField>

      {showPrefs && (
        <fieldset className="fieldset border border-base-300 rounded-box p-3">
          <legend className="fieldset-legend text-sm">{t('propertyPreferences')}</legend>
          <FormField label={t('lookingTo')}>
            <select
              className="select select-bordered"
              value={buyRentPreference}
              onChange={(e) => setBuyRentPreference(e.target.value)}
            >
              <option value="buy">{t('buy')}</option>
              <option value="rent">{t('rent')}</option>
              <option value="either">{t('either')}</option>
            </select>
          </FormField>
          <FormGrid cols={2}>
            <FormField label={t('budgetMin', { currency: currencyCode })} error={err('budgetMin')}>
              <input
                className="input input-bordered"
                type="number"
                min={0}
                value={budgetMin}
                aria-invalid={!!err('budgetMin')}
                onBlur={() => { touch('budgetMin'); revalidate('budgetMin') }}
                onChange={(e) => { setBudgetMin(e.target.value); revalidate('budgetMin') }}
              />
            </FormField>
            <FormField label={t('budgetMax', { currency: currencyCode })} error={err('budgetMax')}>
              <input
                className="input input-bordered"
                type="number"
                min={0}
                value={budgetMax}
                aria-invalid={!!err('budgetMax')}
                onBlur={() => { touch('budgetMax'); revalidate('budgetMax') }}
                onChange={(e) => { setBudgetMax(e.target.value); revalidate('budgetMax') }}
              />
            </FormField>
          </FormGrid>
          <FormField label={t('preferredLocations')}>
            <input
              className="input input-bordered"
              value={preferredLocations}
              placeholder={t('preferredLocationsPlaceholder')}
              onChange={(e) => setPreferredLocations(e.target.value)}
            />
          </FormField>
        </fieldset>
      )}


      <FormField label={t('newPasswordOptional')} error={err('password')}>
        <input
          className="input input-bordered"
          type="password"
          placeholder={t('leaveBlankPlaceholder')}
          minLength={8}
          value={password}
          aria-invalid={!!err('password')}
          onBlur={() => { touch('password'); revalidate('password') }}
          onChange={(e) => { setPassword(e.target.value); revalidate('password') }}
        />
      </FormField>
      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? t('savingChanges') : t('saveChanges')}
      </button>
      <InlineError message={err('_')} />
      {serverError && <p className="text-error text-sm">{serverError}</p>}
      {success && <p className="text-success text-sm">{t('profileUpdated')}</p>}
    </form>
  )
}
