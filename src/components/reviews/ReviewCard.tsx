'use client'

import { useState, useCallback } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { RatingStars } from './RatingStars'

const CRITERIA_LABEL_KEYS: Record<string, string[]> = {
  property: ['value', 'location', 'condition', 'accuracy'],
  agent: ['responsiveness', 'knowledge', 'professionalism'],
  project: ['value', 'amenities', 'constructionQuality', 'location'],
}

function criteriaGroup(targetType: string, review: any) {
  if (targetType === 'property') return review.propertyCriteria
  if (targetType === 'agent') return review.agentCriteria
  if (targetType === 'project') return review.projectCriteria
  return undefined
}

function responderName(review: any): string {
  const by = review.responseBy
  if (!by) return ''
  if (typeof by === 'object') {
    return by.name ?? by.email ?? 'Staff'
  }
  return 'Staff'
}

export function ReviewCard({
  review,
  targetType,
  authenticated,
}: {
  review: any
  targetType: string
  authenticated?: boolean
}) {
  const t = useTranslations('reviews')
  const locale = useLocale()
  const keys = CRITERIA_LABEL_KEYS[targetType] ?? []
  const group = criteriaGroup(targetType, review) ?? {}
  const customer = review.customer
  const name =
    customer && typeof customer === 'object' ? (customer.name ?? customer.email ?? 'Customer') : 'Customer'
  const formatDate = (value?: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale === 'ar' ? 'ar-OM' : 'en-GB', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }).format(new Date(value))
      : ''
  const date = formatDate(review.createdAt)

  const [helpfulCount, setHelpfulCount] = useState(Number(review.helpfulCount) || 0)
  const [voted, setVoted] = useState(false)
  const [voting, setVoting] = useState(false)

  const voteHelpful = useCallback(async () => {
    if (voting || voted) return
    setVoting(true)
    try {
      const res = await fetch(`/api/reviews/${review.id}/helpful`, { method: 'POST' })
      const data = await res.json()
      if (res.ok) {
        setHelpfulCount(data.helpfulCount ?? helpfulCount + 1)
        setVoted(true)
      }
    } catch {
      // ignore
    } finally {
      setVoting(false)
    }
  }, [review.id, voting, voted, helpfulCount])

  const hasResponse = Boolean(review.responseBody)
  const responseDate = formatDate(review.responseAt)

  return (
    <article className="rounded-2xl border border-base-200 bg-base-100 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
            {(name as string).slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-base-content">{name as string}</p>
            <p className="text-xs text-base-content/50">{date}</p>
          </div>
        </div>
        <RatingStars value={Number(review.overall)} />
      </div>

      {review.title && <h4 className="mt-3 font-semibold text-base-content">{review.title}</h4>}
      {review.comment && <p className="mt-1 text-sm leading-relaxed text-base-content/80">{review.comment}</p>}

      {keys.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 border-t border-base-200 pt-3 sm:grid-cols-3">
          {keys.map((key) => {
            const score = Number(group[key])
            if (!score) return null
            return (
              <div key={key} className="flex items-center justify-between text-xs">
                <span className="text-base-content/60">{t(`criteria.${key}`)}</span>
                <RatingStars value={score} size={12} />
              </div>
            )
          })}
        </div>
      )}

      {/* Helpful button */}
      <div className="mt-3 flex items-center gap-2 border-t border-base-200 pt-3">
        <button
          type="button"
          onClick={voteHelpful}
          disabled={!authenticated || voting || voted}
          className={`btn btn-xs ${voted ? 'btn-ghost text-success' : 'btn-ghost'}`}
        >
          {voted ? t('helpfulVoted') : t('helpful')}
          {helpfulCount > 0 && (
            <span className="ml-1 rounded-full bg-base-200 px-1.5 text-xs">{helpfulCount}</span>
          )}
        </button>
      </div>

      {/* Agent/staff response */}
      {hasResponse && (
        <div className="mt-3 rounded-xl bg-base-200/60 p-4">
          <div className="mb-1 flex items-center gap-2">
            <span className="badge badge-primary badge-sm">{t('responseLabel')}</span>
            <span className="text-xs font-semibold text-base-content">{responderName(review)}</span>
            {responseDate && <span className="text-xs text-base-content/50">{responseDate}</span>}
          </div>
          <p className="text-sm leading-relaxed text-base-content/80">{review.responseBody}</p>
        </div>
      )}
    </article>
  )
}
