import React from 'react'
import { FaBuilding, FaLayerGroup, FaCompass, FaShieldHalved } from 'react-icons/fa6'

export function ProjectStatStrip({
  completionStatusLabel,
  expectedCompletionDate,
  unitCount,
  bedRangeLabel,
  locationName,
  ownershipTypeLabel,
  ownershipLabel,
}: {
  completionStatusLabel: string
  expectedCompletionDate?: string | null
  unitCount: string
  bedRangeLabel: string
  locationName: string
  ownershipTypeLabel: string
  ownershipLabel: string
}) {
  return (
    <section aria-label="Project Quick Metrics" className="w-full">
      <div className="stats stats-vertical w-full rounded-2xl border border-base-200 bg-base-100 shadow-soft sm:stats-horizontal">
        <div className="stat px-6 py-4">
          <div className="stat-figure text-primary">
            <FaBuilding className="text-2xl opacity-80" />
          </div>
          <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
            Development Phase
          </div>
          <div className="stat-value font-display text-xl capitalize text-base-content">
            {completionStatusLabel}
          </div>
          <div className="stat-desc text-xs font-medium text-base-content/60">
            {expectedCompletionDate ? `Est. ${expectedCompletionDate}` : 'Verified Masterplan'}
          </div>
        </div>

        <div className="stat px-6 py-4">
          <div className="stat-figure text-primary">
            <FaLayerGroup className="text-2xl opacity-80" />
          </div>
          <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
            Unit Collection
          </div>
          <div className="stat-value font-display text-xl text-base-content">{unitCount}</div>
          <div className="stat-desc text-xs font-medium text-base-content/60">{bedRangeLabel}</div>
        </div>

        <div className="stat px-6 py-4">
          <div className="stat-figure text-primary">
            <FaCompass className="text-2xl opacity-80" />
          </div>
          <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
            Prime Location
          </div>
          <div className="stat-value font-display text-xl text-base-content">{locationName}</div>
          <div className="stat-desc text-xs font-medium text-base-content/60">Sultanate of Oman</div>
        </div>

        <div className="stat px-6 py-4">
          <div className="stat-figure text-primary">
            <FaShieldHalved className="text-2xl opacity-80" />
          </div>
          <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
            Ownership
          </div>
          <div className="stat-value font-display text-xl capitalize text-base-content">
            {ownershipTypeLabel}
          </div>
          <div className="stat-desc text-xs font-medium text-base-content/60">{ownershipLabel}</div>
        </div>
      </div>
    </section>
  )
}
