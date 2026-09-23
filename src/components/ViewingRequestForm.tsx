'use client'
import Link from 'next/link'
import React, { useState } from 'react'
import { makeViewingSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { useTranslations } from 'next-intl'

export const ViewingRequestForm = ({
  propertyId,
  authenticated,
}: {
  propertyId: string
  authenticated: boolean
}) => {
  const t = useTranslations('forms')
  const tValidation = useTranslations('validation')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [serverError, setServerError] = useState('')

  const getValues = () => ({ date, time, customerNotes: notes })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    makeViewingSchema(tValidation),
    getValues,
  )

  if (!authenticated) {
    return (
      <div className="alert alert-info alert-soft">
        <span>
          <Link href="/login" className="link font-semibold">{t('save', { defaultValue: 'Log in' })}</Link>
          {' '}{t('scheduleViewing').toLowerCase()}
        </span>
      </div>
    )
  }

  const today = new Date().toISOString().split('T')[0]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setServerError('')
    const parsed = validateAll()
    if (parsed.errors) {
      setStatus('idle')
      return
    }
    try {
      const res = await fetch('/api/viewings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ property: propertyId, date, time, customerNotes: notes }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setStatus('success')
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
      <div className="alert alert-success alert-soft">
        <span>{t('viewingSuccess')}</span>
      </div>
    )
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <fieldset className="fieldset">
        <legend className="fieldset-legend">{t('date')} <span className="text-error">*</span></legend>
        <input
          type="date"
          value={date}
          min={today}
          className={`input w-full ${err('date') ? 'input-error' : ''}`}
          aria-invalid={!!err('date')}
          onBlur={() => { touch('date'); revalidate('date') }}
          onChange={(e) => { setDate(e.target.value); revalidate('date') }}
        />
        {err('date') && <p className="label text-error">{err('date')}</p>}
      </fieldset>

      <fieldset className="fieldset">
        <legend className="fieldset-legend">{t('time')} <span className="text-error">*</span></legend>
        <input
          type="time"
          value={time}
          className={`input w-full ${err('time') ? 'input-error' : ''}`}
          aria-invalid={!!err('time')}
          onBlur={() => { touch('time'); revalidate('time') }}
          onChange={(e) => { setTime(e.target.value); revalidate('time') }}
        />
        {err('time') && <p className="label text-error">{err('time')}</p>}
      </fieldset>

      <fieldset className="fieldset">
        <legend className="fieldset-legend">{t('notes')}</legend>
        <textarea
          value={notes}
          placeholder={t('notesPlaceholder')}
          className={`textarea w-full ${err('customerNotes') ? 'textarea-error' : ''}`}
          aria-invalid={!!err('customerNotes')}
          onBlur={() => { touch('customerNotes'); revalidate('customerNotes') }}
          onChange={(e) => { setNotes(e.target.value); revalidate('customerNotes') }}
        />
        {err('customerNotes') && <p className="label text-error">{err('customerNotes')}</p>}
      </fieldset>

      {status === 'error' && serverError && (
        <div className="alert alert-error alert-soft">
          <span>{serverError}</span>
        </div>
      )}

      <button type="submit" className="btn btn-sm btn-primary w-full" disabled={status === 'submitting'}>
        {status === 'submitting' ? (
          <>
            <span className="loading loading-spinner loading-sm" /> {t('submitting')}
          </>
        ) : (
          t('requestViewing')
        )}
      </button>
    </form>
  )
}