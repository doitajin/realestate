'use client'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'
import { makeReviewSchema } from '@/lib/schemas'
import { parseForm, fieldError, type FieldError } from '@/lib/validation'

export const ReviewProperty = ({ id }: { id: string }) => {
  const router = useRouter()
  const [reason, setReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (action: 'approve' | 'publish' | 'reject') => {
    const parsed = parseForm(makeReviewSchema(action), { action, reason: reason.trim() })
    if (parsed.errors) {
      setErrors(parsed.errors)
      return
    }
    setErrors(null)
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/properties/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action, reason: parsed.data.reason }),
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
    <div className="review-actions flex flex-wrap gap-2">
      <button type="button" className="btn btn-primary btn-sm" onClick={() => run('approve')} disabled={busy}>
        Approve
      </button>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => run('publish')} disabled={busy}>
        Publish
      </button>
      {!showReject ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowReject(true)} disabled={busy}>
          Reject
        </button>
      ) : (
        <div className="reject-box flex flex-col gap-2">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Rejection reason (required)"
            className="textarea textarea-bordered"
            aria-invalid={!!fieldError(errors, 'reason')}
          />
          {fieldError(errors, 'reason') && (
            <span className="text-error text-xs">{fieldError(errors, 'reason')}</span>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => run('reject')} disabled={busy}>
            Confirm Reject
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setShowReject(false)
              setReason('')
              setErrors(null)
              setError('')
            }}
          >
            Cancel
          </button>
        </div>
      )}
      {error && <p className="text-error text-sm">{error}</p>}
    </div>
  )
}
