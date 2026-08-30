import React from 'react'
import { FaBed, FaBath, FaRulerCombined, FaBuilding } from 'react-icons/fa6'

export function PropertyStatStrip({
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
  return (
    <section aria-label="Key property facts" className="w-full">
      <div className="stats stats-vertical w-full rounded-2xl border border-base-200 bg-base-100 shadow-soft sm:stats-horizontal">
        {beds !== null && (
          <div className="stat px-5 py-4">
            <div className="stat-figure text-primary">
              <FaBed className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              Bedrooms
            </div>
            <div className="stat-value font-display text-xl text-base-content">{beds} {beds === 1 ? 'Bed' : 'Beds'}</div>
            <div className="stat-desc text-xs font-medium text-base-content/60">
              {masterBeds ? `${masterBeds} Master En-Suite` : 'Comfortable Layout'}
            </div>
          </div>
        )}

        {baths !== null && (
          <div className="stat px-5 py-4">
            <div className="stat-figure text-primary">
              <FaBath className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              Bathrooms
            </div>
            <div className="stat-value font-display text-xl text-base-content">{baths} {baths === 1 ? 'Bath' : 'Baths'}</div>
            <div className="stat-desc text-xs font-medium text-base-content/60">
              {guestBaths ? `+${guestBaths} Guest WC` : 'Fitted Sanitary'}
            </div>
          </div>
        )}

        {area && (
          <div className="stat px-5 py-4">
            <div className="stat-figure text-primary">
              <FaRulerCombined className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              Total Area
            </div>
            <div className="stat-value font-display text-xl text-base-content">{area}</div>
            <div className="stat-desc text-xs font-medium text-base-content/60">
              {plotArea ? `Plot: ${plotArea}` : 'Built-Up Area (BUA)'}
            </div>
          </div>
        )}

        {typeName && (
          <div className="stat px-5 py-4">
            <div className="stat-figure text-primary">
              <FaBuilding className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              Property Type
            </div>
            <div className="stat-value font-display text-xl capitalize text-base-content">{typeName}</div>
            <div className="stat-desc text-xs font-medium text-base-content/60">{subtypeName ?? purposeName}</div>
          </div>
        )}
      </div>
    </section>
  )
}
