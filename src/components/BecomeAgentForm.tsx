'use client'
import { useState } from 'react'
import Link from 'next/link'
import { becomeAgentSchema } from '@/lib/schemas'
import { useInlineForm, InlineError } from '@/lib/useInlineForm'
import { FaCheck } from 'react-icons/fa6'
import { BRAND_DOMAIN } from '@/lib/brand'
import { useTranslations } from 'next-intl'

export type AreaOption = { id: string; name: string }

export function BecomeAgentForm({ areas = [] }: { areas?: AreaOption[] }) {
  const t = useTranslations('becomeAgent')
  const tAuth = useTranslations('auth')
  const tCommon = useTranslations('common')
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    licenseNumber: '',
    agency: '',
    experienceYears: '',
    bio: '',
    password: '',
    confirm: '',
  })
  const [selectedAreas, setSelectedAreas] = useState<string[]>([])
  const [locationText, setLocationText] = useState('')
  const [agreeToTerms, setAgreeToTerms] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const getValues = () => ({
    ...form,
    location: areas.length > 0 ? selectedAreas.join(', ') : locationText,
    agreeToTerms,
  })

  const toggleArea = (name: string) => {
    setSelectedAreas((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name],
    )
    revalidate('location')
  }
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } =
    useInlineForm(becomeAgentSchema, getValues)

  const set =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }))
      revalidate(key)
    }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    try {
      const res = await fetch('/api/agent-applications/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...parsed.data,
          experienceYears: parsed.data.experienceYears == null ? undefined : Number(parsed.data.experienceYears),
          agreeToTerms: true,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setFieldError(data.field, data.error ?? 'Could not submit your application.')
        else setServerError(data?.error || 'Could not submit your application.')
        return
      }
      setSuccess(true)
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 md:py-24">
        <div className="flex flex-col items-center gap-6 rounded-3xl border border-base-200 bg-base-100 p-8 text-center shadow-xl sm:p-10">
          <div className="flex h-20 w-20 items-center justify-center bg-success/10 text-4xl text-success shadow-xs">
            <FaCheck />
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl font-bold text-base-content sm:text-3xl">{t('successTitle')}</h1>
            <p className="text-sm leading-relaxed text-base-content/70 sm:text-base">
              {t('successBody')}
            </p>
          </div>
          <Link href="/" className="btn btn-primary mt-2 rounded-xl px-8 font-semibold shadow-md">
            {tCommon('back')}
          </Link>
        </div>
      </div>
    )
  }

  const field = (name: string) => err(name)

  return (
    <div className="card rounded-3xl border border-base-200 bg-base-100 p-6 shadow-xl sm:p-10">
      {serverError && (
        <div className="alert alert-error mb-6 rounded-2xl text-sm shadow-xs" role="alert">
          <span>{serverError}</span>
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="form-control w-full">
            <label className="label">
              <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {t('fullName')} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="text"
              maxLength={120}
              placeholder={t('fullName')}
              className={`input input-bordered w-full rounded-xl text-sm ${field('fullName') ? 'input-error' : 'focus:border-primary'}`}
              value={form.fullName}
              onChange={set('fullName')}
              onBlur={() => {
                touch('fullName')
                revalidate('fullName')
              }}
              required
            />
            <InlineError message={field('fullName')} />
          </div>

          <div className="form-control w-full">
            <label className="label">
              <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {t('email')} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="email"
              placeholder={`mohammed@${BRAND_DOMAIN}`}
              className={`input input-bordered w-full rounded-xl text-sm ${field('email') ? 'input-error' : 'focus:border-primary'}`}
              value={form.email}
              onChange={set('email')}
              onBlur={() => {
                touch('email')
                revalidate('email')
              }}
              required
            />
            <InlineError message={field('email')} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="form-control w-full">
            <label className="label">
              <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {t('phone')}
              </span>
            </label>
            <input
              type="tel"
              placeholder={tAuth('phonePlaceholder')}
              className={`input input-bordered w-full rounded-xl text-sm ${field('phone') ? 'input-error' : 'focus:border-primary'}`}
              value={form.phone}
              onChange={set('phone')}
              onBlur={() => {
                touch('phone')
                revalidate('phone')
              }}
            />
            <InlineError message={field('phone')} />
          </div>

          <div className="form-control w-full">
            <label className="label">
              <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {t('licenseNumber')}
              </span>
            </label>
            <input
              type="text"
              placeholder={t('licenseNumber')}
              className={`input input-bordered w-full rounded-xl text-sm ${field('licenseNumber') ? 'input-error' : 'focus:border-primary'}`}
              value={form.licenseNumber}
              onChange={set('licenseNumber')}
              onBlur={() => {
                touch('licenseNumber')
                revalidate('licenseNumber')
              }}
            />
            <InlineError message={field('licenseNumber')} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="form-control w-full">
            <label className="label">
              <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {t('agency')}
              </span>
            </label>
            <input
              type="text"
              placeholder={tCommon('optional')}
              className={`input input-bordered w-full rounded-xl text-sm ${field('agency') ? 'input-error' : 'focus:border-primary'}`}
              value={form.agency}
              onChange={set('agency')}
              onBlur={() => {
                touch('agency')
                revalidate('agency')
              }}
            />
            <InlineError message={field('agency')} />
          </div>

          <div className="form-control w-full">
            <label className="label">
              <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {t('experience')}
              </span>
            </label>
            <input
              type="number"
              min={0}
              max={50}
              placeholder={tAuth('experiencePlaceholder')}
              className={`input input-bordered w-full rounded-xl text-sm ${field('experienceYears') ? 'input-error' : 'focus:border-primary'}`}
              value={form.experienceYears}
              onChange={set('experienceYears')}
              onBlur={() => {
                touch('experienceYears')
                revalidate('experienceYears')
              }}
            />
            <InlineError message={field('experienceYears')} />
          </div>

          <div className="form-control w-full">
            <label className="label">
              <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {t('areas')}
              </span>
            </label>
            {areas.length > 0 ? (
              <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto rounded-xl border border-base-300 p-3">
                {areas.map((area) => {
                  const active = selectedAreas.includes(area.name)
                  return (
                    <button
                      key={area.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleArea(area.name)}
                      className={`btn btn-sm rounded-full font-medium normal-case ${
                        active ? 'btn-primary' : 'btn-outline border-base-300'
                      }`}
                    >
                      {area.name}
                    </button>
                  )
                })}
              </div>
            ) : (
              <input
                type="text"
                placeholder={t('areas')}
                className={`input input-bordered w-full rounded-xl text-sm ${field('location') ? 'input-error' : 'focus:border-primary'}`}
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                onBlur={() => {
                  touch('location')
                  revalidate('location')
                }}
              />
            )}
            <InlineError message={field('location')} />
          </div>
        </div>

        <div className="form-control w-full">
          <label className="label">
            <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
              {t('message')}
            </span>
          </label>
          <textarea
            rows={4}
            placeholder={t('message')}
            className={`textarea textarea-bordered w-full rounded-2xl text-sm ${field('bio') ? 'textarea-error' : 'focus:border-primary'}`}
            value={form.bio}
            onChange={set('bio')}
            onBlur={() => {
              touch('bio')
              revalidate('bio')
            }}
          />
          <InlineError message={field('bio')} />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="form-control w-full">
            <label className="label">
              <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {tAuth('password')} <span className="text-error">*</span>
              </span>
            </label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                placeholder={tAuth('passwordRequirements')}
                className={`input input-bordered w-full rounded-xl text-sm pr-10 ${field('password') ? 'input-error' : 'focus:border-primary'}`}
                value={form.password}
                onChange={set('password')}
                onBlur={() => {
                  touch('password')
                  revalidate('password')
                }}
                required
              />
              <button
                type="button"
                className="btn btn-ghost btn-xs absolute right-1 top-1/2 -translate-y-1/2"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? tCommon('hide') : tCommon('show')}
              >
                {showPw ? tCommon('hide') : tCommon('show')}
              </button>
            </div>
            <InlineError message={field('password')} />
          </div>

          <div className="form-control w-full">
            <label className="label">
              <span className="label-text text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {tAuth('confirmPassword')} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              placeholder={tAuth('reenterPassword')}
              className={`input input-bordered w-full rounded-xl text-sm ${field('confirm') ? 'input-error' : 'focus:border-primary'}`}
              value={form.confirm}
              onChange={set('confirm')}
              onBlur={() => {
                touch('confirm')
                revalidate('confirm')
              }}
              required
            />
            <InlineError message={field('confirm')} />
          </div>
        </div>

        <div className="form-control pt-2">
          <label className="label cursor-pointer justify-start gap-3">
            <input
              type="checkbox"
              checked={agreeToTerms}
              onChange={(e) => setAgreeToTerms(e.target.checked)}
              className="checkbox checkbox-primary rounded-md"
              required
            />
            <span className="label-text text-xs text-base-content/80">
              {tAuth('agreeTerms')}.
            </span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-4 border-t border-base-200 pt-4">
          <Link href="/agents" className="btn btn-ghost rounded-xl text-sm">
            {tCommon('cancel')}
          </Link>
          <button type="submit" disabled={loading} className="btn btn-primary rounded-xl px-8 font-semibold shadow-md">
            {loading ? <span className="loading loading-spinner loading-sm" /> : t('submit')}
          </button>
        </div>
      </form>
    </div>
  )
}
