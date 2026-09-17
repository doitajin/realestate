'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { FormGrid } from '@/components/FormGrid'
import { useTranslations } from 'next-intl'

export type FollowUpLeadOption = {
  id: number
  label: string
}

/**
 * `leadId` (fixed) takes precedence over the picker: when rendered on a lead
 * detail page the follow-up is always attached to that lead. Without it the
 * agent must pick a lead, otherwise the created follow-up is orphaned from the
 * customer and cannot be actioned.
 */
export const FollowUpForm = ({
  leads = [],
  leadId: fixedLeadId,
}: {
  leads?: FollowUpLeadOption[]
  leadId?: number
}) => {
  const router = useRouter()
  const t = useTranslations('agentLead')
  const tCommon = useTranslations('common')
  const initialLeadId = fixedLeadId ? String(fixedLeadId) : ''
  const [leadId, setLeadId] = useState(initialLeadId)
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState('normal')
  const [type, setType] = useState('call')
  const [dueDate, setDueDate] = useState('')
  const [dueTime, setDueTime] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/agent/follow-ups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead: leadId ? Number(leadId) : undefined,
          title,
          priority,
          type,
          dueDate,
          dueTime: dueTime || undefined,
          notes: notes || undefined,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.error || 'Could not create follow-up.')
        return
      }
      setTitle('')
      setLeadId(initialLeadId)
      setPriority('normal')
      setType('call')
      setDueDate('')
      setDueTime('')
      setNotes('')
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
        + {t('followUpTitle')}
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="card bg-base-100 shadow-sm p-4 flex flex-col gap-3 max-w-3xl">
      {!fixedLeadId && leads.length > 0 && (
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">{t('followUpLead')}</legend>
          <select
            className="select select-bordered w-full"
            value={leadId}
            onChange={(e) => setLeadId(e.target.value)}
            required
          >
            <option value="">{t('followUpNoLead')}</option>
            {leads.map((l) => (
              <option key={l.id} value={String(l.id)}>
                {l.label}
              </option>
            ))}
          </select>
        </fieldset>
      )}
      <fieldset className="fieldset">
        <legend className="fieldset-legend font-semibold">Title</legend>
        <input
          className="input input-bordered w-full"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={160}
        />
      </fieldset>
      <FormGrid cols={3}>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">Priority</legend>
          <select className="select select-bordered w-full" value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </fieldset>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">{t('type')}</legend>
          <select className="select select-bordered w-full" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="call">{t('typeCall')}</option>
            <option value="email">{t('typeEmail')}</option>
            <option value="whatsapp">{t('typeWhatsapp')}</option>
            <option value="visit">{t('typeVisit')}</option>
            <option value="other">{t('typeOther')}</option>
          </select>
        </fieldset>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">Due date</legend>
          <input
            type="date"
            className="input input-bordered w-full"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
        </fieldset>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">Time</legend>
          <input type="time" className="input input-bordered w-full" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
        </fieldset>
      </FormGrid>
      <fieldset className="fieldset">
        <legend className="fieldset-legend font-semibold">Notes</legend>
        <textarea className="textarea textarea-bordered w-full" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </fieldset>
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
