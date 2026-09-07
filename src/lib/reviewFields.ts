import type { Field } from 'payload'

const CRITERIA_LABELS: Record<string, { en: string; ar: string }> = {
  value: { en: 'Value for money', ar: 'القيمة مقابل السعر' },
  location: { en: 'Location', ar: 'الموقع' },
  condition: { en: 'Condition', ar: 'الحالة' },
  accuracy: { en: 'Listing accuracy', ar: 'دقة الإعلان' },
  responsiveness: { en: 'Responsiveness', ar: 'سرعة الاستجابة' },
  knowledge: { en: 'Market knowledge', ar: 'المعرفة بالسوق' },
  professionalism: { en: 'Professionalism', ar: 'الاحترافية' },
  amenities: { en: 'Amenities', ar: 'المرافق' },
  constructionQuality: { en: 'Construction quality', ar: 'جودة البناء' },
}

/** Derived data — writes are only accepted from hooks using overrideAccess. */
const derived = { update: () => false } as const

/**
 * Denormalized rating roll-up added to each reviewable collection
 * (properties, projects, and users for agents). Recomputed by
 * `recomputeRatingSummary` whenever a review is written, moderated or deleted.
 */
export function ratingSummaryField(
  criteria: readonly string[],
  condition?: (data: any, siblingData: any) => boolean,
): Field {
  const criteriaFields: Field[] = []
  for (let i = 0; i < criteria.length; i += 2) {
    const pair = criteria.slice(i, i + 2)
    criteriaFields.push({
      type: 'row',
      fields: pair.map((key) => ({
        name: key,
        type: 'number' as const,
        label: CRITERIA_LABELS[key] ?? { en: key, ar: key },
        access: derived,
        admin: { readOnly: true, width: '50%' },
      })),
    })
  }

  return {
    name: 'ratingSummary',
    type: 'group',
    label: { en: 'Ratings', ar: 'التقييمات' },
    admin: {
      ...(condition ? { condition } : {}),
      description: {
        en: 'Calculated from approved customer reviews. Recalculated automatically — do not edit.',
        ar: 'تُحسب من التقييمات المعتمدة للعملاء. تُعاد حسابتها تلقائياً — لا تقم بالتعديل.',
      },
    },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'average',
            type: 'number',
            label: { en: 'Average rating', ar: 'متوسط التقييم' },
            access: derived,
            admin: { readOnly: true, width: '33%' },
          },
          {
            name: 'count',
            type: 'number',
            label: { en: 'Review count', ar: 'عدد التقييمات' },
            access: derived,
            admin: { readOnly: true, width: '33%' },
          },
          {
            name: 'distribution',
            type: 'json',
            label: { en: 'Star distribution', ar: 'توزيع النجوم' },
            access: derived,
            admin: { readOnly: true, width: '34%', hidden: true },
          },
        ],
      },
      ...criteriaFields,
    ],
  }
}
