'use client'

import { useRouter } from 'next/navigation'
import { useSyncExternalStore, useState } from 'react'
import { ACTIVE_FOLLOW_UP_STATUSES, dashboardDay } from '@/lib/dashboard'

const subscribeNoop = () => () => {}
const getServerToday = () => ''
const getClientToday = () => dashboardDay().today

export const FollowUpItem = ({
  id,
  title,
  dueDate,
  dueTime,
  status,
  priority,
  leadId,
  leadLabel,
  customerName,
  customerPhone,
}: {
  id: number
  title: string
  dueDate?: string
  dueTime?: string
  status: string
  priority: string
  leadId?: number | null
  leadLabel?: string | null
  customerName?: string | null
  customerPhone?: string | null
}) => {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const clientToday = useSyncExternalStore(subscribeNoop, getClientToday, getServerToday)

  const act = async (action: 'complete' | 'cancel') => {
    if (loading) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/agent/follow-ups', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: action === 'complete' ? 'completed' : 'cancelled' }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(typeof data?.error === 'string' ? data.error : 'Could not update follow-up. Please try again.')
      }
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update follow-up. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const dateStr = dueDate
    ? new Date(dueDate).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : ''
  const active = ACTIVE_FOLLOW_UP_STATUSES.includes(status)
  const overdue = Boolean(
    active && dueDate && clientToday && new Date(dueDate).getTime() < new Date(clientToday).getTime(),
  )

  return (
    <li className="flex items-center justify-between gap-2 py-3 border-b border-base-300">
      <div>
        <div className="font-semibold">
          {leadId ? <a href={`/dashboard/agent/leads/${leadId}`}>{title}</a> : title}
        </div>
        {customerName && (
          <div className="text-sm">
            {customerName}
            {customerPhone ? <span className="text-base-content/70"> · {customerPhone}</span> : null}
            {leadLabel ? <span className="text-base-content/70"> · {leadLabel}</span> : null}
          </div>
        )}
        <div className="text-sm text-base-content/70">
          {dateStr}
          {dueTime ? ` · ${dueTime}` : ''} · <span className="badge badge-sm badge-ghost">{priority}</span>
          {overdue ? ' · overdue' : ''}
        </div>
        {error && <p role="alert" className="text-error text-sm">{error}</p>}
      </div>
      {active ? (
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
