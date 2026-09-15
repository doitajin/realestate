import React from 'react'
import { getTranslations } from 'next-intl/server'
import { FaBed, FaBath, FaRulerCombined, FaBuilding } from 'react-icons/fa6'

export async function PropertyStatStrip({
  beds,
  masterBeds,
  baths,
  guestBaths,
  area,
  plotArea,
  typeName,
  subtypeName,
  purposeName,
}: {
  beds: number | null
  masterBeds: number | null
  baths: number | null
  guestBaths: number | null
  area: string | null
  plotArea: string | null
  typeName: string | null
  subtypeName: string | null
  purposeName: string
}) {
  const t = await getTranslations('properties')

  return (
    <section aria-label={t('keyPropertyFacts')} className="w-full">
      <div className="stats stats-vertical w-full rounded-2xl border border-base-200 bg-base-100 shadow-soft sm:stats-horizontal">
        {beds !== null && (
          <div className="stat px-5 py-4">
            <div className="stat-figure text-primary">
              <FaBed className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              {t('statBedrooms')}
            </div>
            <div className="stat-value font-display text-xl text-base-content">
              {t('statBeds', { count: beds })}
            </div>
            <div className="stat-desc text-xs font-medium text-base-content/60">
              {masterBeds ? t('statMasterEnSuite', { count: masterBeds }) : t('statComfortableLayout')}
            </div>
          </div>
        )}

        {baths !== null && (
          <div className="stat px-5 py-4">
            <div className="stat-figure text-primary">
              <FaBath className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              {t('statBathrooms')}
            </div>
            <div className="stat-value font-display text-xl text-base-content">
              {t('statBaths', { count: baths })}
            </div>
            <div className="stat-desc text-xs font-medium text-base-content/60">
              {guestBaths ? t('statGuestWc', { count: guestBaths }) : t('statFittedSanitary')}
            </div>
          </div>
        )}

        {area && (
          <div className="stat px-5 py-4">
            <div className="stat-figure text-primary">
              <FaRulerCombined className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              {t('statTotalArea')}
            </div>
            <div className="stat-value font-display text-xl text-base-content">{area}</div>
            <div className="stat-desc text-xs font-medium text-base-content/60">
              {plotArea ? t('statPlot', { area: plotArea }) : t('statBuiltUpArea')}
            </div>
          </div>
        )}

        {typeName && (
          <div className="stat px-5 py-4">
            <div className="stat-figure text-primary">
              <FaBuilding className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              {t('statPropertyType')}
            </div>
            <div className="stat-value font-display text-xl capitalize text-base-content">{typeName}</div>
            <div className="stat-desc text-xs font-medium text-base-content/60">{subtypeName ?? purposeName}</div>
          </div>
        )}
      </div>
    </section>
  )
}
