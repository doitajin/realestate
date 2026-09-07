import { useTranslations } from 'next-intl'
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

export function ReviewCard({ review, targetType }: { review: any; targetType: string }) {
  const t = useTranslations('reviews')
  const keys = CRITERIA_LABEL_KEYS[targetType] ?? []
  const group = criteriaGroup(targetType, review) ?? {}
  const customer = review.customer
  const name =
    customer && typeof customer === 'object' ? (customer.name ?? customer.email ?? 'Customer') : 'Customer'
  const date = review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''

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
    </article>
  )
}
