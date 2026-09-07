import { useTranslations } from 'next-intl'
import { RatingStars } from './RatingStars'

const CRITERIA_LABEL_KEYS: Record<string, string[]> = {
  property: ['value', 'location', 'condition', 'accuracy'],
  agent: ['responsiveness', 'knowledge', 'professionalism'],
  project: ['value', 'amenities', 'constructionQuality', 'location'],
}

export function ReviewSummary({
  summary,
  targetType,
}: {
  summary?: {
    average?: number
    count?: number
    distribution?: Record<string, number>
    [key: string]: any
  } | null
  targetType: string
}) {
  const t = useTranslations('reviews')
  const count = Number(summary?.count ?? 0)
  const average = Number(summary?.average ?? 0)
  const distribution = summary?.distribution ?? {}
  const keys = CRITERIA_LABEL_KEYS[targetType] ?? []

  if (count === 0) {
    return (
      <div className="rounded-2xl border border-base-200 bg-base-100 p-5 text-center">
        <p className="text-sm text-base-content/60">{t('noReviews')}</p>
      </div>
    )
  }

  const max = Math.max(1, ...Object.values(distribution).map((n) => Number(n)))

  return (
    <div className="rounded-2xl border border-base-200 bg-base-100 p-5">
      <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-center sm:gap-6">
        <div className="text-center">
          <div className="font-display text-4xl font-bold text-primary">{average.toFixed(1)}</div>
          <RatingStars value={average} size={18} />
          <p className="mt-1 text-xs text-base-content/60">
            {count} {count === 1 ? t('reviewSingular') : t('reviewsPlural')}
          </p>
        </div>

        <div className="flex w-full max-w-sm flex-col gap-1">
          {[5, 4, 3, 2, 1].map((star) => {
            const n = Number(distribution[String(star)] ?? 0)
            const pct = (n / max) * 100
            return (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="w-3 text-base-content/50">{star}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-base-200">
                  <div className="h-full rounded-full bg-[#c6a664]" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-6 text-right text-base-content/50">{n}</span>
              </div>
            )
          })}
        </div>
      </div>

      {keys.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-base-200 pt-4 sm:grid-cols-4">
          {keys.map((key) => (
            <div key={key} className="flex flex-col gap-0.5">
              <span className="text-xs text-base-content/60">{t(`criteria.${key}`)}</span>
              <span className="font-semibold text-base-content">{(Number(summary?.[key]) || 0).toFixed(1)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
