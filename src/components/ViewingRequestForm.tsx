'use client'
import Link from 'next/link'
import React, { useState } from 'react'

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
  const [error, setError] = useState('')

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
    setError('')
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
        setError(data.error ?? 'Could not schedule viewing.')
      }
    } catch {
      setStatus('error')
      setError('Could not schedule viewing.')
    }
  }

  if (status === 'success') {
    return <p>Viewing request submitted. We will confirm shortly.</p>
  }

  return (
    <form className="viewing-form" onSubmit={handleSubmit}>
      <label>
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} min={today} required />
      </label>
      <label>
        Time
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
      </label>
      <label>
        Notes (optional)
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Anything we should know?"
        />
      </label>
      <button type="submit" className="btn-primary" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Requesting...' : 'Request Viewing'}
      </button>
      {status === 'error' && <p className="error">{error}</p>}
    </form>
  )
}