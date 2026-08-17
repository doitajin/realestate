'use client'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

export const ReviewProperty = ({ id }: { id: string }) => {
  const router = useRouter()
  const [reason, setReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (action: 'approve' | 'publish' | 'reject') => {
    if (action === 'reject' && !reason.trim()) {
      setError('Please enter a rejection reason.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/properties/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action, reason: reason.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? 'Request failed.')
      router.refresh()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="review-actions">
      <button type="button" className="btn-primary" onClick={() => run('approve')} disabled={busy}>
        Approve
      </button>
      <button type="button" className="btn-primary" onClick={() => run('publish')} disabled={busy}>
        Publish
      </button>
      {!showReject ? (
        <button type="button" className="btn-ghost" onClick={() => setShowReject(true)} disabled={busy}>
          Reject
        </button>
      ) : (
        <div className="reject-box">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Rejection reason (required)"
          />
          <button type="button" className="btn-ghost" onClick={() => run('reject')} disabled={busy}>
            Confirm Reject
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setShowReject(false)
              setReason('')
              setError('')
            }}
          >
            Cancel
          </button>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  )
}