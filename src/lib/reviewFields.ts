import type { Field } from 'payload'
import { collections as labels } from '@/i18n'

/** The scopes that render `ratingSummaryField()`. */
export type RatingScope = 'properties' | 'projects' | 'users'

/** Derived data — writes are only accepted from hooks using overrideAccess. */
const derived = { update: () => false } as const

/**
 * Denormalized rating roll-up added to each reviewable collection
 * (properties, projects, and users for agents). Recomputed by
 * `recomputeRatingSummary` whenever a review is written, moderated or deleted.
 *
 * `scope` is required because the admin copy lives in the catalogue keyed by the
 * **owning collection**: this is one implementation rendered into three scopes,
 * so each needs its own `collections.<slug>.fields.ratingSummary.*` entries.
 * Criterion labels come from the same place rather than a local table — a local
 * `{ en, ar }` map bypasses the catalogue entirely and cannot be checked by
 * `verify-collection-labels.ts`, which only inspects `labels['<slug>'].…`
 * accessors.
 */
export function ratingSummaryField(
  scope: RatingScope,
  criteria: readonly string[],
  condition?: (data: any, siblingData: any) => boolean,
): Field {
  const scopeLabels = labels[scope]

  const criteriaFields: Field[] = []
  for (let i = 0; i < criteria.length; i += 2) {
    const pair = criteria.slice(i, i + 2)
    criteriaFields.push({
      type: 'row',
      fields: pair.map((key) => ({
        name: key,
        type: 'number' as const,
        // An unknown criterion keeps its raw key rather than inventing copy.
        label: scopeLabels.fields[`ratingSummary.${key}`] ?? { en: key, ar: key },
        access: derived,
        admin: { readOnly: true, width: '50%' },
      })),
    })
  }

  return {
    name: 'ratingSummary',
    type: 'group',
    label: scopeLabels.fields['ratingSummary'],
    admin: {
      ...(condition ? { condition } : {}),
      description: scopeLabels.descriptions['ratingSummary'],
    },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'average',
            type: 'number',
            label: scopeLabels.fields['ratingSummary.average'],
            access: derived,
            admin: { readOnly: true, width: '33%' },
          },
          {
            name: 'count',
            type: 'number',
            label: scopeLabels.fields['ratingSummary.count'],
            access: derived,
            admin: { readOnly: true, width: '33%' },
          },
          {
            name: 'distribution',
            type: 'json',
            label: scopeLabels.fields['ratingSummary.distribution'],
            access: derived,
            admin: { readOnly: true, width: '34%', hidden: true },
          },
        ],
      },
      ...criteriaFields,
    ],
  }
}
