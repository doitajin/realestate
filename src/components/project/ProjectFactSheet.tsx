import React from 'react'
import { getTranslations } from 'next-intl/server'
import type { FactRow } from '@/components/property/PropertyFactSheet'

/**
 * Rows carry a stable `key` so the render logic can branch on it. Branching on
 * the (now translated) `label` would silently stop matching on `/ar`.
 */
type FactRowWithKey = FactRow & { key: string }

export async function ProjectFactSheet({
  reference,
  projectTypeLabel,
  completionStatusLabel,
  expectedCompletionDate,
  availableUnits,
  startingPriceLabel,
  priceRangeMaxLabel,
  addressLine,
}: {
  reference?: string | null
  /** Already resolved through the `enums.projectType` catalog by the caller. */
  projectTypeLabel?: string | null
  completionStatusLabel: string
  expectedCompletionDate?: string | null
  availableUnits?: number | null
  startingPriceLabel?: string | null
  priceRangeMaxLabel?: string | null
  addressLine?: string | null
}) {
  const t = await getTranslations('projects')

  const rows: FactRowWithKey[] = [
    { key: 'reference', label: t('factReference'), value: reference || 'PRJ-N/A' },
    {
      key: 'projectType',
      label: t('factProjectType'),
      value: projectTypeLabel || t('factProjectTypeResidential'),
    },
    { key: 'completionStatus', label: t('factCompletionStatus'), value: completionStatusLabel },
  ]
  if (expectedCompletionDate)
    rows.push({ key: 'targetHandover', label: t('factTargetHandover'), value: expectedCompletionDate })
  if (typeof availableUnits === 'number')
    rows.push({
      key: 'availableInventory',
      label: t('factAvailableInventory'),
      value: t('factInventoryUnits', { count: availableUnits }),
    })
  if (priceRangeMaxLabel && startingPriceLabel)
    rows.push({
      key: 'priceRange',
      label: t('factPriceRange'),
      value: `${startingPriceLabel} – ${priceRangeMaxLabel}`,
    })
  if (addressLine) rows.push({ key: 'address', label: t('factAddress'), value: addressLine })

  return (
    <div className="rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-3 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-5">
        <h3 className="border-b border-base-200 pb-2 font-display text-sm font-bold text-base-content">
          {t('summaryHeading')}
        </h3>
        {rows.map((row, i) => (
          <div
            key={row.key}
            className={`flex items-center justify-between text-xs py-1 ${i < rows.length - 1 ? 'border-b border-base-200/60' : ''}`}
          >
            <span className="text-base-content/60">{row.label}</span>
            {row.key === 'completionStatus' ? (
              <span className="badge-sm badge-primary badge-outline font-semibold">{row.value}</span>
            ) : row.key === 'availableInventory' ? (
              <span className="font-bold text-primary">{row.value}</span>
            ) : (
              <span className="font-semibold text-base-content">{row.value}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
