'use client'

import { useRouter } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'
import { FormGrid } from '@/components/FormGrid'
import { useTranslations } from 'next-intl'

const TYPES = [
  { value: 'call', label: 'Call' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'note', label: 'Note' },
  { value: 'viewing', label: 'Viewing' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'status_change', label: 'Status Change' },
]

const OUTCOMES = [
  { value: '', label: '—' },
  { value: 'answered', label: 'Answered' },
  { value: 'no_answer', label: 'No Answer' },
  { value: 'busy', label: 'Busy' },
  { value: 'interested', label: 'Interested' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'call_back', label: 'Call Back' },
]

export const AddActivityForm = ({ leadId }: { leadId: number }) => {
  const router = useRouter()
  const t = useTranslations('agentLead')
  const tCommon = useTranslations('common')
  const modalRef = useRef<HTMLDialogElement>(null)
  const [type, setType] = useState('call')
  const [summary, setSummary] = useState('')
  const [notes, setNotes] = useState('')
  const [outcome, setOutcome] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('')
  const [nextAction, setNextAction] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/agent/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead: leadId,
          type,
          summary: summary || TYPES.find((t) => t.value === type)?.label || 'Activity',
          notes,
          outcome: outcome || undefined,
          durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
          nextAction: nextAction || undefined,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.error || 'Could not add activity.')
        return
      }
      setSummary('')
      setNotes('')
      setOutcome('')
      setDurationMinutes('')
      setNextAction('')
      modalRef.current?.close()
      router.refresh()
    } catch {
      setError('Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => modalRef.current?.showModal()}>
        + {t('addActivity')}
      </button>

      <dialog ref={modalRef} className="modal">
        <div className="modal-box max-w-3xl">
          <h3 className="font-bold text-lg mb-4">{t('addActivity')}</h3>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
<FormGrid cols={2}>
            <fieldset className="fieldset">
              <legend className="fieldset-legend font-semibold">{t('activityType')}</legend>
              <select className="select select-bordered w-full" value={type} onChange={(e) => setType(e.target.value)}>
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </fieldset>
            <fieldset className="fieldset">
              <legend className="fieldset-legend font-semibold">Call outcome</legend>
              <select className="select select-bordered w-full" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
                {OUTCOMES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </fieldset>
          </FormGrid>
          <fieldset className="fieldset">
            <legend className="fieldset-legend font-semibold">{t('activityNote')}</legend>
            <input
              className="input input-bordered w-full"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g. Called customer about 3BR villa"
              required
              maxLength={200}
            />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend font-semibold">Notes</legend>
            <textarea className="textarea textarea-bordered w-full" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </fieldset>
          <FormGrid cols={2}>
            <fieldset className="fieldset">
              <legend className="fieldset-legend font-semibold">Duration (min)</legend>
              <input
                type="number"
                min={0}
                className="input input-bordered w-full"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </fieldset>
            <fieldset className="fieldset">
              <legend className="fieldset-legend font-semibold">Next action</legend>
              <input className="input input-bordered w-full" value={nextAction} onChange={(e) => setNextAction(e.target.value)} />
            </fieldset>
          </FormGrid>
            <div className="flex gap-2 modal-action">
              <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                {loading ? tCommon('loading') : t('submitActivity')}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => modalRef.current?.close()}>
                {tCommon('cancel')}
              </button>
            </div>
            {error && <p className="text-sm text-error">{error}</p>}
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
    </>
  )
}
