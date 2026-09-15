import React from 'react'
import { getTranslations } from 'next-intl/server'
import { FaBuilding, FaLayerGroup, FaCompass, FaShieldHalved } from 'react-icons/fa6'

export async function ProjectStatStrip({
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
  const t = await getTranslations('projects')

  return (
    <section aria-label={t('quickMetricsAria')} className="w-full">
      <div className="stats stats-vertical w-full rounded-2xl border border-base-200 bg-base-100 shadow-soft sm:stats-horizontal">
        <div className="stat px-6 py-4">
          <div className="stat-figure text-primary">
            <FaBuilding className="text-2xl opacity-80" />
          </div>
          <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
            {t('statDevelopmentPhase')}
          </div>
          <div className="stat-value font-display text-xl capitalize text-base-content">
            {completionStatusLabel}
          </div>
          <div className="stat-desc text-xs font-medium text-base-content/60">
            {expectedCompletionDate
              ? t('statEstDate', { date: expectedCompletionDate })
              : t('statVerifiedMasterplan')}
          </div>
        </div>

        <div className="stat px-6 py-4">
          <div className="stat-figure text-primary">
            <FaLayerGroup className="text-2xl opacity-80" />
          </div>
          <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
            {t('statUnitCollection')}
          </div>
          <div className="stat-value font-display text-xl text-base-content">{unitCount}</div>
          <div className="stat-desc text-xs font-medium text-base-content/60">{bedRangeLabel}</div>
        </div>

        <div className="stat px-6 py-4">
          <div className="stat-figure text-primary">
            <FaCompass className="text-2xl opacity-80" />
          </div>
          <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
            {t('statPrimeLocation')}
          </div>
          <div className="stat-value font-display text-xl text-base-content">{locationName}</div>
          <div className="stat-desc text-xs font-medium text-base-content/60">
            {t('statSultanateOfOman')}
          </div>
        </div>

        <div className="stat px-6 py-4">
          <div className="stat-figure text-primary">
            <FaShieldHalved className="text-2xl opacity-80" />
          </div>
          <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
            {t('statOwnership')}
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
