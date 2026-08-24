'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function SubmitPropertyButton({ id }: { id: number | string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/properties/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error || 'Could not submit property.')
        return
      }
      router.refresh()
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-end' }}>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        onClick={submit}
        disabled={loading}
      >
        {loading ? 'Submitting…' : 'Submit for review'}
      </button>
      {error && (
        <span style={{ color: '#dc2626', fontSize: '0.72rem', textAlign: 'right', maxWidth: '12rem' }}>
          {error}
        </span>
      )}
    </span>
  )
}
