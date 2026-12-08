'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { makeProfileSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'
import { FormField } from '@/components/FormField'
import { useLocale, useTranslations } from 'next-intl'
import { avatarInitials } from '@/lib/avatar'

type Initial = {
  name: string
  email: string
  phone: string
  preferredLanguage: string
  emailVerified: boolean
  avatarUrl?: string | null
  isAgent?: boolean
  bio?: string
}

export const ProfileForm = ({
  initial,
}: {
  initial: Initial
}) => {
  const t = useTranslations('profile')
  const tValidation = useTranslations('validation')
  const locale = useLocale()
  const router = useRouter()
  // API routes live at the ROOT `/api/...`, not under the locale prefix.
  // `/${locale}/api/...` resolves to no route (404/500) — see proxy.ts, which
  // only injects the `Authorization: JWT` header for paths starting with `/api`.
  const apiBase = '/api'
  const [name, setName] = useState(initial.name)
  const [phone, setPhone] = useState(initial.phone)
  const [preferredLanguage, setPreferredLanguage] = useState(initial.preferredLanguage)
  const [bio, setBio] = useState(initial.bio ?? '')
  const [password, setPassword] = useState('')
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [resendError, setResendError] = useState('')
  const [avatarPreview, setAvatarPreview] = useState<string | null>(initial.avatarUrl ?? null)
  const [avatarMediaId, setAvatarMediaId] = useState<number | string | null>(null)
  const [avatarError, setAvatarError] = useState('')
  const [avatarLoading, setAvatarLoading] = useState(false)

  // Re-sync the preview when the server prop changes (e.g. after router.refresh()
  // following an avatar upload elsewhere). Adjusting state during render, not in
  // an effect, so the UI updates in the same pass without a cascading render.
  const [syncedInitialUrl, setSyncedInitialUrl] = useState(initial.avatarUrl)
  if (syncedInitialUrl !== initial.avatarUrl) {
    setSyncedInitialUrl(initial.avatarUrl)
    setAvatarPreview(initial.avatarUrl ?? null)
  }

  const getValues = () => ({ name, phone, preferredLanguage, password })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    makeProfileSchema(tValidation),
    getValues,
  )

  // The avatar is applied to the profile immediately (not only on "Save
  // changes"). Two reasons:
  //  - the server then deletes the previously stored file right away instead
  //    of leaving it orphaned on disk/S3;
  //  - picking several photos in a row no longer leaves one media document per
  //    attempt behind — each upload replaces (and so removes) the previous one.
  const applyAvatar = async (avatar: number | string | null, fallbackPreview?: string | null) => {
    const res = await fetch(`${apiBase}/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data?.error || t('couldNotUpdate'))
    }
    setAvatarMediaId(avatar === null ? null : (data.avatar?.id ?? avatar))
    setAvatarPreview(avatar === null ? null : (data.avatarUrl ?? fallbackPreview ?? null))
    router.refresh()
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarError('')
    setAvatarLoading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`${apiBase}/media`, {
        method: 'POST',
        body: fd,
        credentials: 'include',
      })
      const text = await res.text()
      if (!res.ok) {
        let data: any = {}
        try { data = JSON.parse(text) } catch { /* ignore */ }
        throw new Error(data?.error || `Upload failed with status ${res.status}`)
      }
      const parsed = JSON.parse(text)
      const media = parsed.doc ?? parsed
      await applyAvatar(media.id, media.url ?? media.thumbnailURL ?? null)
      setSuccess(true)
    } catch (err: any) {
      setAvatarError(err?.message ?? 'Could not upload image.')
    } finally {
      setAvatarLoading(false)
      e.target.value = ''
    }
  }

  const handleRemoveAvatar = async () => {
    setAvatarError('')
    setAvatarLoading(true)
    try {
      await applyAvatar(null)
      setSuccess(true)
    } catch (err: any) {
      setAvatarError(err?.message ?? t('couldNotUpdate'))
    } finally {
      setAvatarLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    setSuccess(false)
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)

    // The avatar is saved on upload/remove (see `applyAvatar`), so it is not
    // part of this payload — the form only handles the text fields + password.
    const body: any = { ...parsed.data }
    if (initial.isAgent) {
      body.bio = bio
      body.locale = locale
    }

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
      if (data.avatarUrl !== undefined) {
        setAvatarPreview(data.avatarUrl ?? null)
        setAvatarMediaId(data.avatar?.id ?? (data.avatar === null ? null : avatarMediaId))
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
                {avatarInitials(name)}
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
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={handleRemoveAvatar}
              disabled={avatarLoading}
            >
              Remove
            </button>
          )}
        </div>
      </div>
      {avatarError && <p className="text-error text-sm">{avatarError}</p>}

      <FormField label={t('name')} error={err('name')} required>
        <input
          className="input input-sm input-bordered"
          value={name}
          maxLength={120}
          aria-invalid={!!err('name')}
          onBlur={() => { touch('name'); revalidate('name') }}
          onChange={(e) => { setName(e.target.value); revalidate('name') }}
        />
      </FormField>
      <FormField label={t('email')}>
        <input className="input input-sm input-bordered" value={initial.email} disabled />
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
          className="input input-sm input-bordered"
          value={phone}
          aria-invalid={!!err('phone')}
          onBlur={() => { touch('phone'); revalidate('phone') }}
          onChange={(e) => { setPhone(e.target.value); revalidate('phone') }}
        />
      </FormField>
      <FormField label={t('preferredLanguage')}>
        <select
          className="select select-sm select-bordered"
          value={preferredLanguage}
          onChange={(e) => setPreferredLanguage(e.target.value)}
        >
          <option value="en">{t('english')}</option>
          <option value="ar">{t('arabic')}</option>
        </select>
      </FormField>

      {initial.isAgent && (
        <FormField label={t('agentBio')}>
          <textarea
            className="textarea textarea-bordered w-full"
            rows={4}
            maxLength={2000}
            value={bio}
            placeholder={t('agentBioPlaceholder')}
            onChange={(e) => setBio(e.target.value)}
          />
        </FormField>
      )}

      <FormField label={t('newPasswordOptional')} error={err('password')}>
        <input
          className="input input-sm input-bordered"
          type="password"
          placeholder={t('leaveBlankPlaceholder')}
          minLength={8}
          value={password}
          aria-invalid={!!err('password')}
          onBlur={() => { touch('password'); revalidate('password') }}
          onChange={(e) => { setPassword(e.target.value); revalidate('password') }}
        />
      </FormField>
      <button type="submit" className="btn btn-sm btn-primary" disabled={loading}>
        {loading ? t('savingChanges') : t('saveChanges')}
      </button>
      <InlineError message={err('_')} />
      {serverError && <p className="text-error text-sm">{serverError}</p>}
      {success && <p className="text-success text-sm">{t('profileUpdated')}</p>}
    </form>
  )
}
