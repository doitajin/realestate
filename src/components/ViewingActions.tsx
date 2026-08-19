'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export const ViewingActions = ({ viewingId, status }: { viewingId: number; status: string }) => {
  const router = useRouter()
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  const cancellable = !['cancelled', 'completed', 'no_show'].includes(status)

  const cancel = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/viewings/${viewingId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      })
      if (res.ok) {
        setDone('Viewing cancelled.')
        router.refresh()
      } else {
        const d = await res.json().catch(() => ({}))
        setError(d.error ?? 'Could not cancel.')
      }
    } catch {
      setError('Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  const reschedule = async () => {
    if (!date) {
      setError('Pick a new date.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/viewings/${viewingId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reschedule', date, time }),
      })
      if (res.ok) {
        setDone('Reschedule request sent. The agent will confirm.')
        router.refresh()
      } else {
        const d = await res.json().catch(() => ({}))
        setError(d.error ?? 'Could not reschedule.')
      }
    } catch {
      setError('Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {cancellable && (
        <button className="btn btn-error btn-sm" onClick={cancel} disabled={busy}>
          Cancel viewing
        </button>
      )}
      <div className="divider my-1">Request reschedule</div>
      <label className="form-control">
        <span className="label-text mb-1">New date</span>
        <input
          type="date"
          className="input input-bordered input-sm"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <label className="form-control">
        <span className="label-text mb-1">New time</span>
        <input
          type="time"
          className="input input-bordered input-sm"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
      </label>
      <button className="btn btn-outline btn-sm" onClick={reschedule} disabled={busy}>
        Send reschedule request
      </button>
      {error && <p className="text-error text-sm">{error}</p>}
      {done && <p className="text-success text-sm">{done}</p>}
    </div>
  )
}
