'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export const FollowUpItem = ({
  id,
  title,
  dueDate,
  dueTime,
  status,
  priority,
  leadId,
}: {
  id: number
  title: string
  dueDate?: string
  dueTime?: string
  status: string
  priority: string
  leadId?: number | null
}) => {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const act = async (action: 'complete' | 'cancel') => {
    setLoading(true)
    try {
      await fetch('/api/agent/follow-ups', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: action === 'complete' ? 'completed' : 'cancelled' }),
      })
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  const dateStr = dueDate
    ? new Date(dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : ''
  const overdue = dueDate && new Date(dueDate).getTime() < new Date().getTime() && status === 'pending'

  return (
    <li className="flex items-center justify-between gap-2 py-3 border-b border-base-300">
      <div>
        <div className="font-semibold">
          {leadId ? <a href={`/dashboard/agent/leads/${leadId}`}>{title}</a> : title}
        </div>
        <div className="text-sm text-base-content/70">
          {dateStr}
          {dueTime ? ` · ${dueTime}` : ''} · <span className="badge badge-sm badge-ghost">{priority}</span>
          {overdue ? ' · overdue' : ''}
        </div>
      </div>
      {status === 'pending' || status === 'in_progress' ? (
        <div className="flex gap-2">
          <button
            type="button"
            className="btn btn-primary btn-xs"
            disabled={loading}
            onClick={() => act('complete')}
          >
            Complete
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            disabled={loading}
            onClick={() => act('cancel')}
          >
            Cancel
          </button>
        </div>
      ) : (
        <span className="badge badge-sm badge-ghost">{status}</span>
      )}
    </li>
  )
}
