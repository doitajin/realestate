import React from 'react'
import type { FactRow } from '@/components/property/PropertyFactSheet'

export function ProjectFactSheet({
  reference,
  projectType,
  completionStatusLabel,
  expectedCompletionDate,
  availableUnits,
  startingPriceLabel,
  priceRangeMaxLabel,
  addressLine,
}: {
  reference?: string | null
  projectType?: string | null
  completionStatusLabel: string
  expectedCompletionDate?: string | null
  availableUnits?: number | null
  startingPriceLabel?: string | null
  priceRangeMaxLabel?: string | null
  addressLine?: string | null
}) {
  const rows: FactRow[] = [
    { label: 'Reference Code', value: reference || 'PRJ-N/A' },
    { label: 'Project Type', value: projectType ? projectType.replace(/_/g, ' ') : 'Residential' },
    { label: 'Completion Status', value: completionStatusLabel },
  ]
  if (expectedCompletionDate) rows.push({ label: 'Target Handover', value: expectedCompletionDate })
  if (typeof availableUnits === 'number') rows.push({ label: 'Available Inventory', value: `${availableUnits} Units` })
  if (priceRangeMaxLabel && startingPriceLabel)
    rows.push({ label: 'Price Range', value: `${startingPriceLabel} – ${priceRangeMaxLabel}` })
  if (addressLine) rows.push({ label: 'Address', value: addressLine })

  return (
    <div className="rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-3 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-5">
        <h3 className="border-b border-base-200 pb-2 font-display text-sm font-bold text-base-content">
          Project Summary
        </h3>
        {rows.map((row, i) => (
          <div
            key={row.label}
            className={`flex items-center justify-between text-xs py-1 ${i < rows.length - 1 ? 'border-b border-base-200/60' : ''}`}
          >
            <span className="text-base-content/60">{row.label}</span>
            {row.label === 'Completion Status' ? (
              <span className="badge-sm badge-primary badge-outline font-semibold">{row.value}</span>
            ) : row.label === 'Available Inventory' ? (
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
