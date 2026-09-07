'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useLocale } from 'next-intl'
import { profileSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'
import { FormField } from '@/components/FormField'
import { FormGrid } from '@/components/FormGrid'
import { PropertyPreferencesFieldset } from '@/components/PropertyPreferencesFieldset'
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
  avatarUrl?: string | null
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
  const locale = useLocale()
  const showPrefs = showPropertyPreferences !== false
  const router = useRouter()
  const apiBase = `/${locale}/api`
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
  const [avatarPreview, setAvatarPreview] = useState<string | null>(initial.avatarUrl ?? null)
  const [avatarMediaId, setAvatarMediaId] = useState<number | null>(null)
  const [avatarError, setAvatarError] = useState('')
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})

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

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarError('')
    setAvatarLoading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      console.log('[Avatar Debug] ProfileForm uploading file:', file.name, file.size, file.type)
      const res = await fetch(`${apiBase}/media`, {
        method: 'POST',
        body: fd,
        credentials: 'include',
      })
      console.log('[Avatar Debug] ProfileForm upload response status:', res.status, 'statusText:', res.statusText)
      const text = await res.text()
      console.log('[Avatar Debug] ProfileForm upload response body:', text)
      if (!res.ok) {
        let data: any = {}
        try { data = JSON.parse(text) } catch { /* ignore */ }
        throw new Error(data?.error || `Upload failed with status ${res.status}`)
      }
      const parsed = JSON.parse(text)
      const media = parsed.doc ?? parsed
      setAvatarMediaId(media.id)
      setAvatarPreview(media.url ?? media.thumbnailURL ?? null)
      console.log('[Avatar Debug] ProfileForm upload success media.id:', media.id, 'media.url:', media.url)
    } catch (err: any) {
      console.error('[Avatar Debug] ProfileForm upload error:', err)
      setAvatarError(err?.message ?? 'Could not upload image.')
      setAvatarMediaId(null)
      setAvatarPreview(null)
    } finally {
      setAvatarLoading(false)
      e.target.value = ''
    }
  }

  const handleRemoveAvatar = async () => {
    setAvatarPreview(null)
    setAvatarMediaId(null)
    setAvatarError('')
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    setSuccess(false)
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)

    const body: any = {
      ...parsed.data,
      budgetMin: parsed.data.budgetMin ?? null,
      budgetMax: parsed.data.budgetMax ?? null,
    }
    if (avatarMediaId !== null) {
      body.avatar = avatarMediaId
    } else if (avatarPreview === null && initial.avatarUrl) {
      body.avatar = null
    }
    console.log('[Avatar Debug] ProfileForm submit body.avatar:', body.avatar, 'initial.avatarUrl:', initial.avatarUrl)

    try {
      const res = await fetch(`${apiBase}/profile`, {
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
      if (data.avatarUrl) {
        setAvatarPreview(data.avatarUrl)
        setAvatarMediaId(data.avatar?.id ?? avatarMediaId)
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
      <div className="flex items-center gap-4">
        <div className="avatar">
          <div className="w-20 ring-4 ring-base-200">
            {avatarPreview ? (
              <img src={avatarPreview} alt={name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-xl">
                {name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label className="btn btn-sm btn-primary cursor-pointer">
            {avatarLoading ? t('uploading') ?? 'Uploading...' : t('changeAvatar') ?? 'Change photo'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
              disabled={avatarLoading}
            />
          </label>
          {avatarPreview && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={handleRemoveAvatar}>
              Remove
            </button>
          )}
        </div>
      </div>
      {avatarError && <p className="text-error text-sm">{avatarError}</p>}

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
        <PropertyPreferencesFieldset
          buyRentPreference={buyRentPreference}
          budgetMin={budgetMin}
          budgetMax={budgetMax}
          preferredLocations={preferredLocations}
          currencyCode={currencyCode}
          onChange={(field, value) => {
            if (field === 'buyRentPreference') setBuyRentPreference(value)
            else if (field === 'budgetMin') setBudgetMin(value)
            else if (field === 'budgetMax') setBudgetMax(value)
            else if (field === 'preferredLocations') setPreferredLocations(value)
          }}
          onBlur={(field) => {
            setTouched((prev) => ({ ...prev, [field]: true }))
            revalidate(field)
          }}
          errors={{
            budgetMin: err('budgetMin'),
            budgetMax: err('budgetMax'),
          }}
          touched={{
            budgetMin: touched.budgetMin,
            budgetMax: touched.budgetMax,
          }}
        />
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
