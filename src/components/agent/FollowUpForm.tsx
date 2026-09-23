'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { FormGrid } from '@/components/FormGrid'
import { useTranslations } from 'next-intl'
import { makeFollowUpSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'

export type FollowUpLeadOption = {
  id: number
  label: string
}

/** Form state. Every value is a string — `<select>` and `<input>` give strings. */
type FollowUpValues = {
  lead: string
  title: string
  priority: string
  type: string
  dueDate: string
  dueTime: string
  notes: string
}

/**
 * `leadId` (fixed) takes precedence over the picker: when rendered on a lead
 * detail page the follow-up is always attached to that lead. Without it the
 * agent must pick a lead, otherwise the created follow-up is orphaned from the
 * customer and cannot be actioned.
 *
 * Validation is Zod (`makeFollowUpSchema`), not the native `required`/`maxLength`
 * attributes: those were the only guard here, so a value the browser considered
 * valid — e.g. `priority="urgent "`, or a `dueDate` of `2026-13-45` on a browser
 * without a date picker — reached the route and then Postgres. The `required`
 * attributes are kept for `aria-required`, and `noValidate` switches off native
 * constraint validation so the messages come from one localised source.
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
  const tValidation = useTranslations('validation')
  const initialLeadId = fixedLeadId ? String(fixedLeadId) : ''
  const [values, setValues] = useState<FollowUpValues>(() => ({
    lead: initialLeadId,
    title: '',
    priority: 'normal',
    type: 'call',
    dueDate: '',
    dueTime: '',
    notes: '',
  }))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  /**
   * The picker only renders when the form is not pinned to a lead *and* there is
   * at least one lead to choose from, so `lead` is only required under that same
   * condition. Requiring it whenever `fixedLeadId` is absent would raise an error
   * for an agent with no leads, with no field on screen to clear it.
   */
  const showLeadPicker = !fixedLeadId && leads.length > 0
  const schema = useMemo(
    () => makeFollowUpSchema({ requireLead: showLeadPicker }, tValidation),
    [showLeadPicker, tValidation],
  )

  /**
   * `setField` computes the next value set and hands it to `revalidate` directly.
   * `revalidate` runs before React has applied the `setValues` queued just above
   * it, so reading the render's `values` inside `revalidate` would validate the
   * *previous* keystroke — a field's error would lag one character behind, and a
   * `maxLength` error would survive the edit that fixed it.
   */
  const { err, validateAll, touch, revalidate } = useInlineForm(schema, () => values)

  const setField =
    (key: keyof FollowUpValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const next = { ...values, [key]: e.target.value }
      setValues(next)
      revalidate(key, next)
    }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    try {
      const { lead, title, priority, type, dueDate, dueTime, notes } = parsed.data
      const res = await fetch('/api/agent/follow-ups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead: lead ? Number(lead) : undefined,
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
        setError(data?.error || tCommon('errorDescription'))
        return
      }
      setValues({
        lead: initialLeadId,
        title: '',
        priority: 'normal',
        type: 'call',
        dueDate: '',
        dueTime: '',
        notes: '',
      })
      setOpen(false)
      router.refresh()
    } catch {
      setError(tCommon('errorDescription'))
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

  const field = (name: keyof FollowUpValues) => err(name)

  return (
    <form onSubmit={handleSubmit} noValidate className="card bg-base-100 shadow-sm p-4 flex flex-col gap-3 max-w-3xl">
      {showLeadPicker && (
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">
            {t('followUpLead')} <span className="text-error">*</span>
          </legend>
          <select
            className={`select select-bordered w-full ${field('lead') ? 'select-error' : ''}`}
            value={values.lead}
            onChange={setField('lead')}
            onBlur={() => touch('lead')}
            aria-invalid={!!field('lead')}
            required
          >
            <option value="">{t('followUpNoLead')}</option>
            {leads.map((l) => (
              <option key={l.id} value={String(l.id)}>
                {l.label}
              </option>
            ))}
          </select>
          {field('lead') && <p className="label text-error">{field('lead')}</p>}
        </fieldset>
      )}
      <fieldset className="fieldset">
        <legend className="fieldset-legend font-semibold">
          {t('followUpTitleLabel')} <span className="text-error">*</span>
        </legend>
        <input
          className={`input input-bordered w-full ${field('title') ? 'input-error' : ''}`}
          value={values.title}
          onChange={setField('title')}
          onBlur={() => touch('title')}
          aria-invalid={!!field('title')}
          required
          maxLength={160}
        />
        {field('title') && <p className="label text-error">{field('title')}</p>}
      </fieldset>
      <FormGrid cols={3}>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">{t('leadPriority')}</legend>
          <select
            className={`select select-bordered w-full ${field('priority') ? 'select-error' : ''}`}
            value={values.priority}
            onChange={setField('priority')}
            onBlur={() => touch('priority')}
            aria-invalid={!!field('priority')}
          >
            <option value="low">{t('priorityLow')}</option>
            <option value="normal">{t('priorityNormal')}</option>
            <option value="high">{t('priorityHigh')}</option>
            <option value="urgent">{t('priorityUrgent')}</option>
          </select>
          {field('priority') && <p className="label text-error">{field('priority')}</p>}
        </fieldset>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">{t('type')}</legend>
          <select
            className={`select select-bordered w-full ${field('type') ? 'select-error' : ''}`}
            value={values.type}
            onChange={setField('type')}
            onBlur={() => touch('type')}
            aria-invalid={!!field('type')}
          >
            <option value="call">{t('typeCall')}</option>
            <option value="email">{t('typeEmail')}</option>
            <option value="whatsapp">{t('typeWhatsapp')}</option>
            <option value="visit">{t('typeVisit')}</option>
            <option value="other">{t('typeOther')}</option>
          </select>
          {field('type') && <p className="label text-error">{field('type')}</p>}
        </fieldset>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">
            {t('followUpDueDate')} <span className="text-error">*</span>
          </legend>
          <input
            type="date"
            className={`input input-bordered w-full ${field('dueDate') ? 'input-error' : ''}`}
            value={values.dueDate}
            onChange={setField('dueDate')}
            onBlur={() => touch('dueDate')}
            aria-invalid={!!field('dueDate')}
            required
          />
          {field('dueDate') && <p className="label text-error">{field('dueDate')}</p>}
        </fieldset>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-semibold">{t('followUpTime')}</legend>
          <input
            type="time"
            className={`input input-bordered w-full ${field('dueTime') ? 'input-error' : ''}`}
            value={values.dueTime}
            onChange={setField('dueTime')}
            onBlur={() => touch('dueTime')}
            aria-invalid={!!field('dueTime')}
          />
          {field('dueTime') && <p className="label text-error">{field('dueTime')}</p>}
        </fieldset>
      </FormGrid>
      <fieldset className="fieldset">
        <legend className="fieldset-legend font-semibold">{t('followUpNote')}</legend>
        <textarea
          className={`textarea textarea-bordered w-full ${field('notes') ? 'textarea-error' : ''}`}
          value={values.notes}
          onChange={setField('notes')}
          onBlur={() => touch('notes')}
          aria-invalid={!!field('notes')}
        />
        {field('notes') && <p className="label text-error">{field('notes')}</p>}
      </fieldset>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
          {loading ? tCommon('loading') : tCommon('save')}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          {tCommon('cancel')}
        </button>
      </div>
      {error && (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
