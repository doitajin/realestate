import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import { ratingSummaryField } from '@/lib/reviewFields'
import { REVIEW_CRITERIA } from '@/lib/reviewShared'

export const ratingsReviewsTab: Tab = {
  label: labels['properties'].tabs.ratingsReviews,
  fields: [ratingSummaryField('properties', REVIEW_CRITERIA.property)],
}
