'use client'
import React, { useState } from 'react'
import { makeEnquirySchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { FaCheck, FaPaperPlane } from 'react-icons/fa6'
import { useTranslations } from 'next-intl'
import { ConsentFields, emptyConsent, type ConsentValues } from '@/components/consent/ConsentFields'

export const EnquiryForm = ({
  propertyId,
  authenticated = true,
}: {
  propertyId: string
  authenticated?: boolean
}) => {
  const t = useTranslations('forms')
  const tConsent = useTranslations('consent')
  const tValidation = useTranslations('validation')
  const [consent, setConsent] = useState<ConsentValues>(emptyConsent)
  const [consentError, setConsentError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [contactMethod, setContactMethod] = useState('email')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [serverError, setServerError] = useState('')

  const getValues = () => ({
    message,
    preferredContactMethod: contactMethod,
    name,
    email,
    phone,
  })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    makeEnquirySchema(!authenticated, tValidation),
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setServerError('')
    const parsed = validateAll()
    // Oman PDPL: consent is a hard precondition, checked before any data is sent.
    // It is evaluated together with the field errors so the mandatory checkbox is
    // never silently skipped just because some other field happens to be invalid.
    const consentMissing = !consent.privacyAccepted
    setConsentError(consentMissing ? tConsent('requiredError') : null)
    if (parsed.errors || consentMissing) {
      setStatus('idle')
      return
    }
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          property: propertyId,
          message,
          preferredContactMethod: contactMethod,
          name,
          email,
          phone,
          consent,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setStatus('success')
        setMessage('')
      } else {
        setStatus('error')
        if (data.field) setFieldError(data.field, data.error ?? t('errorBody'))
        else setServerError(data.error ?? t('errorBody'))
      }
    } catch {
      setStatus('error')
      setServerError(t('errorBody'))
    }
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-success/20 bg-success/5 p-8 text-center">
        <div className="flex size-12 items-center justify-center bg-success text-white text-xl shadow-sm">
          <FaCheck />
        </div>
        <h3 className="font-display text-base font-bold text-base-content">{t('successTitle')}</h3>
        <p className="text-xs leading-relaxed text-base-content/70">
          {t('successBody')}
        </p>
      </div>
    )
  }

  const field = (name: string) => err(name)

  return (
    <form className="flex flex-col gap-4 w-full" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="alert alert-error alert-soft">
          <span>{serverError}</span>
        </div>
      )}

      {!authenticated && (
        <>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">{t('name')} <span className="text-error">*</span></legend>
            <input
              type="text"
              placeholder="Ahmed Al-Balushi"
              value={name}
              className={`input w-full ${field('name') ? 'input-error' : ''}`}
              aria-invalid={!!field('name')}
              onBlur={() => { touch('name'); revalidate('name') }}
              onChange={(e) => { setName(e.target.value); revalidate('name') }}
              required
            />
            {field('name') && <p className="label text-error">{field('name')}</p>}
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">{t('email')} <span className="text-error">*</span></legend>
            <input
              type="email"
              placeholder="ahmed@example.com"
              value={email}
              className={`input w-full ${field('email') ? 'input-error' : ''}`}
              aria-invalid={!!field('email')}
              onBlur={() => { touch('email'); revalidate('email') }}
              onChange={(e) => { setEmail(e.target.value); revalidate('email') }}
              required
            />
            {field('email') && <p className="label text-error">{field('email')}</p>}
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">{t('phone')}</legend>
            <input
              type="tel"
              placeholder="+968 9123 4567"
              value={phone}
              className={`input w-full ${field('phone') ? 'input-error' : ''}`}
              aria-invalid={!!field('phone')}
              onBlur={() => { touch('phone'); revalidate('phone') }}
              onChange={(e) => { setPhone(e.target.value); revalidate('phone') }}
            />
            {field('phone') && <p className="label text-error">{field('phone')}</p>}
          </fieldset>
        </>
      )}

      <fieldset className="fieldset">
        <legend className="fieldset-legend">{t('message')} <span className="text-error">*</span></legend>
        <textarea
          rows={3}
          value={message}
          placeholder={t('message')}
          className={`textarea w-full ${field('message') ? 'textarea-error' : ''}`}
          aria-invalid={!!field('message')}
          onBlur={() => { touch('message'); revalidate('message') }}
          onChange={(e) => { setMessage(e.target.value); revalidate('message') }}
          required
        />
        {field('message') && <p className="label text-error">{field('message')}</p>}
      </fieldset>

      <fieldset className="fieldset">
        <legend className="fieldset-legend">{t('subject', { defaultValue: 'Preferred Contact Method' })}</legend>
        <select
          value={contactMethod}
          className="select select-sm w-full"
          onChange={(e) => setContactMethod(e.target.value)}
        >
          <option value="email">{t('email')}</option>
          <option value="phone">{t('phone')}</option>
          <option value="whatsapp">{t('whatsappCta')}</option>
        </select>
      </fieldset>

      <ConsentFields
        values={consent}
        onChange={(next) => {
          setConsent(next)
          if (next.privacyAccepted) setConsentError(null)
        }}
        error={consentError}
        showAi
      />

      {err('_') && <p className="label text-error">{err('_')}</p>}

      <button
        type="submit"
        className="btn btn-sm btn-primary w-full gap-2 font-semibold text-sm mt-2 shadow-sm"
        disabled={status === 'submitting'}
      >
        {status === 'submitting' ? (
          <span className="loading loading-spinner loading-sm"></span>
        ) : (
          <>
            <FaPaperPlane className="text-xs" />
            <span>{t('sendEnquiry')}</span>
          </>
        )}
      </button>
    </form>
  )
}