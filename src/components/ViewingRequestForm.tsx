'use client'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import { makeViewingSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { useTranslations } from 'next-intl'
import { Calendar, Clock } from 'lucide-react'

type SlotStatus = {
  time: string
  available: boolean
  reason?: 'past' | 'outside_hours' | 'blocked' | 'booked'
}

function addDaysIso(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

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
  const [quickDates, setQuickDates] = useState<Array<{ label: string; iso: string }>>([])
  const [today, setToday] = useState('')
  const [slots, setSlots] = useState<SlotStatus[]>([])
  const [loadedDate, setLoadedDate] = useState<string>('')

  const getValues = () => ({ date, time, customerNotes: notes })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    makeViewingSchema(tValidation),
    getValues,
  )

  useEffect(() => {
    let cancelled = false
    Promise.resolve().then(() => {
      if (cancelled) return
      const tomorrow = addDaysIso(1)
      setToday(new Date().toISOString().split('T')[0])
      setQuickDates([
        { label: t('tomorrow'), iso: tomorrow },
        { label: t('inThreeDays'), iso: addDaysIso(3) },
        { label: t('nextWeek'), iso: addDaysIso(7) },
      ])
      setDate((prev) => prev || tomorrow)
    })
    return () => {
      cancelled = true
    }
  }, [t])

  useEffect(() => {
    if (!authenticated || !date) return
    let cancelled = false
    fetch(`/api/viewings/availability?property=${encodeURIComponent(propertyId)}&date=${encodeURIComponent(date)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return
        const nextSlots = Array.isArray(data?.slots) ? (data.slots as SlotStatus[]) : []
        setSlots(nextSlots)
        setLoadedDate(date)
        const firstAvailable = nextSlots.find((s) => s.available)
        setTime((prev) => {
          if (prev && nextSlots.some((s) => s.time === prev && s.available)) return prev
          return firstAvailable?.time ?? prev ?? ''
        })
      })
      .catch(() => {
        if (!cancelled) {
          setSlots([])
          setLoadedDate(date)
        }
      })
    return () => {
      cancelled = true
    }
  }, [authenticated, date, propertyId])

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

  const slotsLoading = authenticated && Boolean(date) && loadedDate !== date
  const visibleSlots = authenticated && date && loadedDate === date ? slots : []
  const availableCount = visibleSlots.filter((s) => s.available).length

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
        <legend className="fieldset-legend flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-primary" />
          <span>{t('date')} <span className="text-error">*</span></span>
        </legend>

        {quickDates.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5" aria-label={t('quickDates')}>
            {quickDates.map((chip) => {
              const selected = date === chip.iso
              return (
                <button
                  key={chip.iso}
                  type="button"
                  onClick={() => {
                    setDate(chip.iso)
                    revalidate('date')
                  }}
                  className={`btn btn-xs rounded-lg ${selected ? 'btn-primary' : 'btn-ghost border border-base-300'}`}
                >
                  {chip.label}
                </button>
              )
            })}
          </div>
        )}

        <input
          type="date"
          value={date}
          min={today}
          className={`input input-sm w-full ${err('date') ? 'input-error' : ''}`}
          aria-invalid={!!err('date')}
          onBlur={() => { touch('date'); revalidate('date') }}
          onChange={(e) => { setDate(e.target.value); revalidate('date') }}
        />
        {err('date') && <p className="label text-error">{err('date')}</p>}
      </fieldset>

      <fieldset className="fieldset">
        <legend className="fieldset-legend flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-primary" />
          <span>{t('availableSlots')} <span className="text-error">*</span></span>
        </legend>

        {slotsLoading ? (
          <div className="flex items-center gap-2 rounded-lg border border-base-200 bg-base-200/40 px-3 py-2 text-xs text-base-content/70">
            <span className="loading loading-spinner loading-xs" />
            <span>{t('loadingSlots')}</span>
          </div>
        ) : visibleSlots.length > 0 ? (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              {visibleSlots.map((slot) => {
                const selected = time === slot.time
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => {
                      setTime(slot.time)
                      revalidate('time')
                    }}
                    title={
                      slot.available
                        ? slot.time
                        : slot.reason === 'booked'
                          ? t('slotBooked')
                          : t('slotUnavailable')
                    }
                    className={`btn btn-xs h-8 rounded-lg font-mono ${
                      !slot.available
                        ? 'btn-disabled opacity-45 line-through'
                        : selected
                          ? 'btn-primary'
                          : 'btn-outline border-base-300 text-base-content hover:border-primary'
                    }`}
                  >
                    {slot.time}
                  </button>
                )
              })}
            </div>
            {availableCount === 0 && (
              <p className="mt-1.5 text-xs text-warning">{t('noSlotsAvailable')}</p>
            )}
          </>
        ) : (
          <input
            type="time"
            value={time}
            className={`input input-sm w-full ${err('time') ? 'input-error' : ''}`}
            aria-invalid={!!err('time')}
            onBlur={() => { touch('time'); revalidate('time') }}
            onChange={(e) => { setTime(e.target.value); revalidate('time') }}
          />
        )}
        {err('time') && <p className="label text-error">{err('time')}</p>}
      </fieldset>

      <fieldset className="fieldset">
        <legend className="fieldset-legend">{t('notes')}</legend>
        <textarea
          value={notes}
          placeholder={t('notesPlaceholder')}
          className={`textarea textarea-sm w-full ${err('customerNotes') ? 'textarea-error' : ''}`}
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