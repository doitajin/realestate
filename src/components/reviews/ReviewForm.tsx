'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { StarRatingInput } from './RatingStars'
import { useRouter } from 'next/navigation'

const CRITERIA_KEYS: Record<string, string[]> = {
  property: ['value', 'location', 'condition', 'accuracy'],
  agent: ['responsiveness', 'knowledge', 'professionalism'],
  project: ['value', 'amenities', 'constructionQuality', 'location'],
}

export function ReviewForm({
  targetType,
  targetId,
  onSubmitted,
  onCancel,
}: {
  targetType: 'property' | 'agent' | 'project'
  targetId: string
  onSubmitted: () => void
  onCancel?: () => void
}) {
  const t = useTranslations('reviews')
  const router = useRouter()
  const criteriaKeys = CRITERIA_KEYS[targetType] ?? []

  const [overall, setOverall] = useState(0)
  const [criteria, setCriteria] = useState<Record<string, number>>({})
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType,
        targetId,
        overall,
        title,
        comment,
        criteria,
      }),
    })

    setSubmitting(false)

    if (res.status === 401) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`)
      return
    }
    if (res.ok) {
      setDone(true)
      onSubmitted()
      return
    }
    const body = await res.json().catch(() => ({}))
    setError(body.error ?? t('errorGeneric'))
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5 text-center">
        <p className="font-semibold text-primary">{t('thanksForReview')}</p>
        <p className="mt-1 text-sm text-base-content/70">{t('pendingNote')}</p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-base-200 bg-base-100 p-5">
      <div>
        <label className="mb-1 block text-sm font-semibold text-base-content">{t('yourRating')}</label>
        <StarRatingInput name="overall" value={overall} onChange={setOverall} labels={t('yourRating')} />
      </div>

      {criteriaKeys.map((key) => (
        <div key={key} className="flex items-center justify-between gap-4">
          <span className="text-sm text-base-content/80">{t(`criteria.${key}`)}</span>
          <StarRatingInput
            name={key}
            value={criteria[key] ?? 0}
            onChange={(n) => setCriteria((c) => ({ ...c, [key]: n }))}
            labels={t(`criteria.${key}`)}
          />
        </div>
      ))}

      <div>
        <label className="mb-1 block text-sm font-semibold text-base-content">{t('headline')}</label>
        <input
          type="text"
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('headlinePlaceholder')}
          className="input input-sm input-bordered w-full rounded-xl"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-semibold text-base-content">{t('comment')}</label>
        <textarea
          required
          minLength={20}
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t('commentPlaceholder')}
          className="textarea textarea-sm textarea-bordered w-full rounded-xl"
        />
      </div>

      {error && (
        <p className="rounded-xl bg-error/10 px-3 py-2 text-sm text-error">{error}</p>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={submitting || overall === 0} className="btn btn-sm btn-primary rounded-xl">
          {submitting ? t('submitting') : t('submit')}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn btn-sm btn-ghost rounded-xl">
            {t('cancel')}
          </button>
        )}
      </div>
    </form>
  )
}
