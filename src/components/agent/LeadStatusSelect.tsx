'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

const STATUS_ORDER = [
  'new',
  'assigned',
  'contacted',
  'qualified',
  'viewing_requested',
  'viewing_scheduled',
  'negotiating',
  'converted',
  'lost',
]

const LABELS: Record<string, string> = {
  new: 'New',
  assigned: 'Assigned',
  contacted: 'Contacted',
  qualified: 'Qualified',
  viewing_requested: 'Viewing Requested',
  viewing_scheduled: 'Viewing Scheduled',
  negotiating: 'Negotiating',
  converted: 'Converted',
  lost: 'Lost',
}

export const LeadStatusSelect = ({ leadId, current }: { leadId: number; current: string }) => {
  const router = useRouter()
  const [status, setStatus] = useState(current)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = async (value: string) => {
    setStatus(value)
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/agent/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: value }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.error || 'Could not update status.')
        setStatus(current)
        return
      }
      router.refresh()
    } catch {
      setError('Something went wrong.')
      setStatus(current)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <select
        className="select select-bordered select-sm"
        value={status}
        disabled={loading}
        onChange={(e) => handleChange(e.target.value)}
      >
        {STATUS_ORDER.map((s) => (
          <option key={s} value={s}>
            {LABELS[s] ?? s}
          </option>
        ))}
      </select>
      {loading && <span className="text-sm text-base-content/70">Saving…</span>}
      {error && <span className="text-sm text-error">{error}</span>}
    </div>
  )
}
