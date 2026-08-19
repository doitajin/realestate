'use client'
import Link from 'next/link'
import React, { useState } from 'react'
import { viewingSchema } from '@/lib/schemas'
import { parseForm, fieldError, type FieldError } from '@/lib/validation'

export const ViewingRequestForm = ({
  propertyId,
  authenticated,
}: {
  propertyId: string
  authenticated: boolean
}) => {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [serverError, setServerError] = useState('')

  if (!authenticated) {
    return (
      <p className="muted">
        <Link href="/login">Log in</Link> to schedule a viewing.
      </p>
    )
  }

  const today = new Date().toISOString().split('T')[0]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setServerError('')
    const parsed = parseForm(viewingSchema, { date, time, customerNotes: notes })
    if (parsed.errors) {
      setErrors(parsed.errors)
      setStatus('idle')
      return
    }
    setErrors(null)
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
        setServerError(data.error ?? 'Could not schedule viewing.')
      }
    } catch {
      setStatus('error')
      setServerError('Could not schedule viewing.')
    }
  }

  if (status === 'success') {
    return <p>Viewing request submitted. We will confirm shortly.</p>
  }

  return (
    <form className="viewing-form flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Date</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} min={today} className="input input-bordered" aria-invalid={!!fieldError(errors, 'date')} />
        {fieldError(errors, 'date') && (
          <span className="text-error text-xs mt-1">{fieldError(errors, 'date')}</span>
        )}
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Time</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input input-bordered" aria-invalid={!!fieldError(errors, 'time')} />
        {fieldError(errors, 'time') && (
          <span className="text-error text-xs mt-1">{fieldError(errors, 'time')}</span>
        )}
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Notes (optional)</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Anything we should know?"
          className="textarea textarea-bordered"
          aria-invalid={!!fieldError(errors, 'customerNotes')}
        />
        {fieldError(errors, 'customerNotes') && (
          <span className="text-error text-xs mt-1">{fieldError(errors, 'customerNotes')}</span>
        )}
      </label>
      <button type="submit" className="btn-primary btn btn-primary" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Requesting...' : 'Request Viewing'}
      </button>
      {status === 'error' && <p className="error text-error text-sm">{serverError}</p>}
    </form>
  )
}
