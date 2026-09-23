'use client'

import { useEffect, useState, useCallback } from 'react'
import { useTranslations } from 'next-intl'
import { ReviewSummary } from './ReviewSummary'
import { ReviewCard } from './ReviewCard'
import { ReviewCardSkeleton } from '@/components/Skeleton'
import { ReviewForm } from './ReviewForm'
import { useRouter } from 'next/navigation'

export function ReviewSection({
  targetType,
  targetId,
  summary,
  authenticated,
}: {
  targetType: 'property' | 'agent' | 'project'
  targetId: string
  summary?: any
  authenticated: boolean
}) {
  const t = useTranslations('reviews')
  const router = useRouter()

  const [reviews, setReviews] = useState<any[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [eligibility, setEligibility] = useState<{
    checked: boolean
    eligible?: boolean
    reason?: string
  }>({ checked: false })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(
        `/api/reviews?targetType=${targetType}&targetId=${encodeURIComponent(targetId)}&page=${page}`,
      )
      const data = await res.json()
      setReviews(Array.isArray(data.docs) ? data.docs : [])
      setTotalPages(data.totalPages ?? 1)
    } catch {
      setReviews([])
    } finally {
      setLoading(false)
    }
  }, [targetType, targetId, page])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await load()
    })()
    return () => {
      cancelled = true
    }
  }, [load])

  const checkEligibility = useCallback(async () => {
    if (!authenticated) {
      setEligibility({ checked: true, eligible: false, reason: 'login_required' })
      return
    }
    const res = await fetch(
      `/api/reviews/eligible?targetType=${targetType}&targetId=${encodeURIComponent(targetId)}`,
    )
    const data = await res.json()
    setEligibility({ checked: true, eligible: data.eligible, reason: data.reason })
  }, [authenticated, targetType, targetId])

  const onWriteClick = () => {
    if (!authenticated) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`)
      return
    }
    checkEligibility()
    setShowForm(true)
  }

  return (
    <section className="flex flex-col gap-4" id="reviews">
      <h2 className="font-display text-2xl font-bold text-base-content">{t('reviewsTitle')}</h2>

      <ReviewSummary summary={summary} targetType={targetType} />

      {authenticated && !showForm && (
        <button type="button" onClick={onWriteClick} className="btn btn-outline btn-primary w-fit rounded-xl">
          {t('writeReview')}
        </button>
      )}

      {showForm && eligibility.checked && (
        <div className="flex flex-col gap-3">
          {eligibility.eligible ? (
            <ReviewForm targetType={targetType} targetId={targetId} onSubmitted={() => setShowForm(false)} onCancel={() => setShowForm(false)} />
          ) : (
            <p className="rounded-xl bg-base-200 px-4 py-3 text-sm text-base-content/70">
              {t(`ineligible.${eligibility.reason ?? 'no_interaction'}`)}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="flex flex-col gap-4" role="status" aria-busy="true">
            <span className="sr-only">{t('loading')}</span>
            {Array.from({ length: 3 }, (_, i) => (
              <ReviewCardSkeleton key={i} />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-base-content/50">{t('noReviewsYet')}</p>
        ) : (
          reviews.map((r) => <ReviewCard key={r.id} review={r} targetType={targetType} authenticated={authenticated} />)
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            {t('prev')}
          </button>
          <span className="px-2 py-1 text-sm text-base-content/60">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="btn btn-sm btn-ghost rounded-xl"
          >
            {t('next')}
          </button>
        </div>
      )}
    </section>
  )
}
