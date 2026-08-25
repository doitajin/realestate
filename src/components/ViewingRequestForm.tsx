'use client'
import Link from 'next/link'
import React, { useState } from 'react'
import { viewingSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'
import { FormField } from './FormField'
import { FormGrid } from './FormGrid'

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
  const [serverError, setServerError] = useState('')

  const getValues = () => ({ date, time, customerNotes: notes })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    viewingSchema,
    getValues,
  )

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
        if (data.field) setFieldError(data.field, data.error ?? 'Could not schedule viewing.')
        else setServerError(data.error ?? 'Could not schedule viewing.')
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
    <form className="viewing-form" onSubmit={handleSubmit} noValidate>
      <FormGrid cols={1}>
        <FormField label="Date" error={err('date')} full>
          <input
            type="date"
            value={date}
            min={today}
            className="input input-bordered"
            aria-invalid={!!err('date')}
            onBlur={() => { touch('date'); revalidate('date') }}
            onChange={(e) => { setDate(e.target.value); revalidate('date') }}
          />
        </FormField>
        <FormField label="Time" error={err('time')} full>
          <input
            type="time"
            value={time}
            className="input input-bordered"
            aria-invalid={!!err('time')}
            onBlur={() => { touch('time'); revalidate('time') }}
            onChange={(e) => { setTime(e.target.value); revalidate('time') }}
          />
        </FormField>
        <FormField label="Notes (optional)" error={err('customerNotes')} full>
          <textarea
            value={notes}
            placeholder="Anything we should know?"
            className="textarea textarea-bordered"
            aria-invalid={!!err('customerNotes')}
            onBlur={() => { touch('customerNotes'); revalidate('customerNotes') }}
            onChange={(e) => { setNotes(e.target.value); revalidate('customerNotes') }}
          />
        </FormField>
      </FormGrid>
      <button type="submit" className="btn btn-primary mt-4" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Requesting...' : 'Request Viewing'}
      </button>
      <InlineError message={err('_')} />
      {status === 'error' && <p className="text-error text-sm">{serverError}</p>}
    </form>
  )
}
