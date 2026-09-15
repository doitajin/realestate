'use client'

import { useState, useTransition } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { RatingStars } from '@/components/reviews/RatingStars'

const REVIEW_STATUSES = ['pending', 'approved', 'rejected', 'flagged'] as const
type ReviewStatus = (typeof REVIEW_STATUSES)[number]

const isReviewStatus = (value: unknown): value is ReviewStatus =>
  typeof value === 'string' && (REVIEW_STATUSES as readonly string[]).includes(value)

const STATUS_BADGE: Record<ReviewStatus, string> = {
  pending: 'text-warning',
  approved: 'text-success',
  rejected: 'text-error',
  flagged: 'text-info',
}

type ReviewRow = {
  id: number
  targetType?: 'property' | 'agent' | 'project'
  targetLabel?: string
  targetHref?: string
  customerLabel?: string
  overall: number
  title?: string
  comment: string
  status?: string
  moderationNote?: string
  createdAt?: string
}

/** Fallback labels are injected so this stays free of hardcoded English. */
type Fallbacks = { property: string; agent: string; project: string }

function targetInfo(review: any, locale: string, fallback: Fallbacks) {
  const type = review.targetType
  let label = '—'
  let collection = ''
  let id: number | string | undefined
  if (type === 'property' && review.property) {
    label = locTextFallback(review.property.title, locale) || fallback.property
    collection = 'properties'
    id = review.property.id
  } else if (type === 'agent' && review.agent) {
    label = locTextFallback(review.agent.name, locale) || fallback.agent
    collection = 'users'
    id = review.agent.id
  } else if (type === 'project' && review.project) {
    label = locTextFallback(review.project.name, locale) || fallback.project
    collection = 'projects'
    id = review.project.id
  }
  return {
    label,
    href: collection && id ? `/admin/collections/${collection}/${id}` : undefined,
  }
}

function locTextFallback(value: any, locale: string): string {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (value[locale]) return value[locale]
  return value.en || value.ar || ''
}

function customerLabel(review: any, locale: string, fallback: string) {
  if (!review.customer) return '—'
  return locTextFallback(review.customer.name, locale) || review.customer.email || fallback
}

export function ReviewsQueue({
  reviews,
  counts,
  activeStatus,
  page,
  totalPages,
  totalDocs,
  onModerate,
  onBulk,
}: {
  reviews: any[]
  counts: Record<string, number>
  activeStatus: ReviewStatus
  page: number
  totalPages: number
  totalDocs: number
  onModerate: (id: number, status: ReviewStatus, note?: string) => Promise<void>
  onBulk: (ids: number[], status: ReviewStatus) => Promise<void>
}) {
  const locale = useLocale()
  const t = useTranslations('reviewsQueue')
  const tStatus = useTranslations('status')
  const router = useRouter()
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [pending, startTransition] = useTransition()

  const rows: ReviewRow[] = reviews.map((r: any) => {
    const tInfo = targetInfo(r, locale, {
      property: t('fallbackProperty'),
      agent: t('fallbackAgent'),
      project: t('fallbackProject'),
    })
    return {
      id: Number(r.id),
      targetType: r.targetType,
      targetLabel: tInfo.label,
      targetHref: tInfo.href,
      customerLabel: customerLabel(r, locale, t('fallbackCustomer')),
      overall: Number(r.overall) || 0,
      title: r.title || '',
      comment: r.comment || '',
      status: r.status,
      moderationNote: r.moderationNote,
      createdAt: r.createdAt,
    }
  })

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const setNote = (id: number, value: string) => setNotes((prev) => ({ ...prev, [id]: value }))

  const moderate = (id: number, status: ReviewStatus) => {
    const note = notes[id]?.trim() || undefined
    startTransition(async () => {
      await onModerate(id, status, note)
      setNotes((prev) => ({ ...prev, [id]: '' }))
      router.refresh()
    })
  }

  const bulk = (status: ReviewStatus) => {
    const ids = [...selected]
    if (ids.length === 0) return
    startTransition(async () => {
      await onBulk(ids, status)
      setSelected(new Set())
      router.refresh()
    })
  }

  const baseHref = `/${locale}/dashboard/admin/reviews`

  return (
    <div className="space-y-4">
      {/* Bulk action bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-box border border-base-300 bg-base-100 p-3">
        <span className="text-sm text-base-content/70">
          {t('selected', { count: selected.size })}
        </span>
        <button
          type="button"
          disabled={selected.size === 0 || pending}
          onClick={() => bulk('approved')}
          className="btn btn-success btn-xs"
        >
          {t('approveSelected')}
        </button>
        <button
          type="button"
          disabled={selected.size === 0 || pending}
          onClick={() => bulk('rejected')}
          className="btn btn-error btn-xs"
        >
          {t('rejectSelected')}
        </button>
        <button
          type="button"
          disabled={selected.size === 0 || pending}
          onClick={() => bulk('flagged')}
          className="btn btn-info btn-xs"
        >
          {t('flagSelected')}
        </button>
      </div>

      <div className="overflow-x-auto rounded-box border border-base-300">
        <table className="table table-zebra">
          <thead>
            <tr>
              <th>
                <span className="sr-only">{t('colSelect')}</span>
              </th>
              <th>{t('colTarget')}</th>
              <th>{t('colCustomer')}</th>
              <th>{t('colRating')}</th>
              <th>{t('colReview')}</th>
              <th>{t('colSubmitted')}</th>
              <th className="text-right">{t('colModerate')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="align-top">
                <td>
                  <input
                    type="checkbox"
                    checked={selected.has(r.id)}
                    onChange={() => toggle(r.id)}
                    className="checkbox checkbox-xs"
                  />
                </td>
                <td>
                  <div className="flex flex-col gap-0.5">
                    <span className="badge badge-ghost badge-sm capitalize">{r.targetType}</span>
                    <span className="font-semibold text-base-content">
                      {r.targetHref ? (
                        <a href={r.targetHref} target="_blank" rel="noreferrer" className="link link-hover">
                          {r.targetLabel}
                        </a>
                      ) : (
                        r.targetLabel
                      )}
                    </span>
                  </div>
                </td>
                <td className="whitespace-nowrap text-sm text-base-content/80">{r.customerLabel}</td>
                <td>
                  <div className="flex flex-col items-start gap-1">
                    <RatingStars value={r.overall} size={14} />
                    <span className="text-xs text-base-content/60">{r.overall}/5</span>
                  </div>
                </td>
                <td className="max-w-sm">
                  <div className="text-sm text-base-content">{r.title}</div>
                  <p className="text-xs text-base-content/60">{r.comment.slice(0, 140)}</p>
                  {isReviewStatus(r.status) && r.status !== 'pending' && (
                    <span className={`badge ${STATUS_BADGE[r.status]} badge-sm mt-1`}>
                      {tStatus(r.status)}
                    </span>
                  )}
                  {r.moderationNote && (
                    <p className="mt-1 text-xs italic text-base-content/50">“{r.moderationNote}”</p>
                  )}
                </td>
                <td className="whitespace-nowrap text-xs text-base-content/60">
                  {r.createdAt ? new Date(r.createdAt).toLocaleDateString(locale) : '—'}
                </td>
                <td className="text-right">
                  <div className="flex flex-col items-end gap-1.5">
                    <input
                      type="text"
                      value={notes[r.id] ?? ''}
                      onChange={(e) => setNote(r.id, e.target.value)}
                      placeholder={t('notePlaceholder')}
                      className="input input-bordered input-xs w-40"
                    />
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => moderate(r.id, 'approved')}
                        className="btn btn-success btn-xs"
                      >
                        {t('approve')}
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => moderate(r.id, 'rejected')}
                        className="btn btn-error btn-xs"
                      >
                        {t('reject')}
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => moderate(r.id, 'flagged')}
                        className="btn btn-info btn-xs"
                      >
                        {t('flag')}
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 border-t border-base-300 pt-4">
          <span className="text-sm text-base-content/70">
            {t('pageOf', { page, totalPages, totalDocs })}
          </span>
          <div className="flex gap-2">
            <a
              href={`${baseHref}?status=${activeStatus}&page=${page - 1}`}
              className={`btn btn-ghost btn-sm ${page <= 1 ? 'btn-disabled' : ''}`}
            >
              {t('prev')}
            </a>
            <a
              href={`${baseHref}?status=${activeStatus}&page=${page + 1}`}
              className={`btn btn-ghost btn-sm ${page >= totalPages ? 'btn-disabled' : ''}`}
            >
              {t('next')}
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
