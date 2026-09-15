'use client'

import React from 'react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import type { MapSettings } from '@/lib/map/settings'
import { FaLocationDot } from 'react-icons/fa6'

function MapLoading() {
  const t = useTranslations('properties')
  return (
    <div className="flex h-[360px] w-full items-center justify-center bg-base-200/50 text-xs text-base-content/40">
      <span className="loading loading-spinner loading-sm mr-2" /> {t('mapLoading')}
    </div>
  )
}

const MapView = dynamic(
  () => import('@/components/map/MapView').then((mod) => mod.MapView),
  {
    ssr: false,
    loading: MapLoading,
  },
)

/**
 * Shared by the property and project detail pages. `eyebrow`, `heading` and
 * `description` are supplied by the project page; the defaults are resolved
 * from the catalog so no English literal can leak onto `/ar`.
 */
export function PropertyLocationSection({
  locationName,
  addressLine,
  landmark,
  lat,
  lng,
  mapSettings,
  eyebrow,
  heading,
  description,
  zoom = 15,
}: {
  locationName: string
  addressLine?: string | null
  landmark?: string | null
  lat: number | string
  lng: number | string
  mapSettings: MapSettings
  eyebrow?: string
  heading?: string
  description?: string
  zoom?: number
}) {
  const t = useTranslations('properties')
  return (
    <section className="flex flex-col gap-6 rounded-3xl bg-base-200/80 p-4 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <Eyebrow>{eyebrow ?? t('locationEyebrow')}</Eyebrow>
          <h2>{heading ?? t('locationHeading')}</h2>
          <p className="text-sm text-base-content/70">
            {description ?? t('locationBody', { location: locationName })}
          </p>
          {(addressLine || landmark) && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-base-content/60">
              <FaLocationDot className="flex-shrink-0 text-primary/70" />
              <span>
                {addressLine ? addressLine : ''}
                {landmark ? ` ${t('locationNear', { landmark })}` : ''}
              </span>
            </p>
          )}
        </div>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
          target="_blank"
          rel="noreferrer"
          className="btn btn-outline btn-sm self-start gap-1.5 rounded-xl text-xs font-semibold sm:self-auto"
        >
          <span>{t('openInGoogleMaps')}</span>
          <span>↗</span>
        </a>
      </div>

      <div className="overflow-hidden rounded-3xl bg-base-200/80 p-1.5 z-1 shadow-soft ring-1 ring-base-content/5">
        <div className="overflow-hidden rounded-[calc(1.5rem-0.375rem)]">
          <MapView
            lat={Number(lat)}
            lng={Number(lng)}
            zoom={zoom}
            height={360}
            provider={mapSettings.provider}
            googleMapsApiKey={mapSettings.googleMapsApiKey}
            maplibreStyleUrl={mapSettings.maplibreStyleUrl}
          />
        </div>
      </div>
    </section>
  )
}
