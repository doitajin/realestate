'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { FormGrid } from '@/components/FormGrid'
import { useTranslations } from 'next-intl'

const DAYS = [
  { value: 'sunday', label: 'Sunday' },
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
]

const BLOCK_REASONS = [
  { value: 'leave', label: 'Leave' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'personal', label: 'Personal' },
  { value: 'training', label: 'Training' },
  { value: 'other', label: 'Other' },
]

export const AvailabilityForm = () => {
  const router = useRouter()
  const t = useTranslations('agentLead')
  const tCommon = useTranslations('common')
  const [kind, setKind] = useState('recurring')
  const [dayOfWeek, setDayOfWeek] = useState('monday')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('17:00')
  const [blockStart, setBlockStart] = useState('')
  const [blockEnd, setBlockEnd] = useState('')
  const [blockReason, setBlockReason] = useState('leave')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const data: Record<string, any> = { kind }
    if (kind === 'recurring') {
      data.dayOfWeek = dayOfWeek
      data.startTime = startTime
      data.endTime = endTime
    } else {
      if (!blockStart || !blockEnd) {
        setError('Start and end are required for blocked time.')
        setLoading(false)
        return
      }
      data.blockStart = blockStart
      data.blockEnd = blockEnd
      data.blockReason = blockReason
    }
    try {
      const res = await fetch('/api/agent/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setError(d?.error || 'Could not save availability.')
        return
      }
      setOpen(false)
      router.refresh()
    } catch {
      setError('Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
        + Add
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="card bg-base-100 shadow-sm p-4 flex flex-col gap-3 max-w-lg">
      <fieldset className="fieldset">
        <legend className="fieldset-legend font-semibold">Type</legend>
        <select className="select select-bordered w-full" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="recurring">Recurring hours</option>
          <option value="blocked">Blocked time</option>
        </select>
      </fieldset>

      {kind === 'recurring' ? (
        <FormGrid cols={3}>
          <fieldset className="fieldset">
            <legend className="fieldset-legend font-semibold">Day</legend>
            <select className="select select-bordered w-full" value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)}>
              {DAYS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend font-semibold">Start</legend>
            <input type="time" className="input input-bordered w-full" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend font-semibold">End</legend>
            <input type="time" className="input input-bordered w-full" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </fieldset>
        </FormGrid>
      ) : (
        <FormGrid cols={3}>
          <fieldset className="fieldset">
            <legend className="fieldset-legend font-semibold">From</legend>
            <input type="date" className="input input-bordered w-full" value={blockStart} onChange={(e) => setBlockStart(e.target.value)} />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend font-semibold">To</legend>
            <input type="date" className="input input-bordered w-full" value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend font-semibold">Reason</legend>
            <select className="select select-bordered w-full" value={blockReason} onChange={(e) => setBlockReason(e.target.value)}>
              {BLOCK_REASONS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </fieldset>
        </FormGrid>
      )}

      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
          {loading ? tCommon('loading') : tCommon('save')}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          {tCommon('cancel')}
        </button>
      </div>
      {error && <p className="text-sm text-error">{error}</p>}
    </form>
  )
}
