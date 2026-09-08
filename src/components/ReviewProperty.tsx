'use client'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'
import { makeReviewSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'
import { useTranslations } from 'next-intl'

export const ReviewProperty = ({ id }: { id: string }) => {
  const t = useTranslations('forms')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const [reason, setReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const getValues = () => ({ action: 'reject' as const, reason: reason.trim() })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    makeReviewSchema('reject'),
    getValues,
  )

  const run = async (action: 'approve' | 'publish' | 'reject') => {
    if (action === 'reject') {
      const parsed = validateAll()
      if (parsed.errors) return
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
      if (!res.ok) {
        if (data.field) setFieldError(data.field, data.error ?? t('errorBody'))
        else setError(data.error ?? t('errorBody'))
        return
      }
      router.refresh()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn btn-primary btn-sm" onClick={() => run('approve')} disabled={busy}>
        {t('approve')}
      </button>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => run('publish')} disabled={busy}>
        {t('approve')}
      </button>
      {!showReject ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowReject(true)} disabled={busy}>
          {t('reject')}
        </button>
      ) : (
        <div className="flex flex-col gap-2">
          <textarea
            value={reason}
            placeholder={t('reasonForRejection')}
            className="textarea textarea-sm textarea-bordered"
            aria-invalid={!!err('reason')}
            onBlur={() => { touch('reason'); revalidate('reason') }}
            onChange={(e) => { setReason(e.target.value); revalidate('reason') }}
          />
          <InlineError message={err('reason')} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => run('reject')} disabled={busy}>
            {t('confirm')} {t('reject')}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setShowReject(false)
              setReason('')
              setError('')
            }}
          >
            {tCommon('cancel')}
          </button>
        </div>
      )}
      <InlineError message={err('_')} />
      {error && <p className="text-error text-sm">{error}</p>}
    </div>
  )
}