import React from 'react'
import { getTranslations } from 'next-intl/server'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import { FaLayerGroup, FaBuilding, FaSliders } from 'react-icons/fa6'

export type FactRow = { label: string; value: string }

export async function PropertyFactSheet({
  specs,
  rooms,
  customFields = [],
}: {
  specs: FactRow[]
  rooms: FactRow[]
  customFields?: FactRow[]
}) {
  if (specs.length === 0 && rooms.length === 0 && customFields.length === 0) return null
  const t = await getTranslations('properties')

  const cardCount =
    (specs.length > 0 ? 1 : 0) +
    (rooms.length > 0 ? 1 : 0) +
    (customFields.length > 0 ? 1 : 0)

  const gridClass =
    cardCount >= 3
      ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid grid-cols-1 gap-4 sm:grid-cols-2'

  return (
    <section className="flex flex-col gap-6 rounded-3xl bg-base-200/80 p-4 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-1">
        <Eyebrow>{t('specEyebrow')}</Eyebrow>
        <h2>{t('specHeading')}</h2>
        <p className="text-sm text-base-content/70">{t('specBody')}</p>
      </div>

      <div className={gridClass}>
        {specs.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-base-200 bg-base-100 p-5 shadow-xs">
            <h3 className="flex items-center gap-2 border-b border-base-200 pb-2 font-display text-sm font-bold text-base-content">
              <FaLayerGroup className="text-primary" /> {t('specUnitHeading')}
            </h3>
            <div className="flex flex-col gap-2 text-xs">
              {specs.map((row, i) => (
                <div
                  key={row.label}
                  className={`flex justify-between ${i < specs.length - 1 ? 'border-b border-base-200/50 py-1' : 'py-1'}`}
                >
                  <span className="text-base-content/60">{row.label}</span>
                  <span className="font-semibold text-base-content">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {rooms.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-base-200 bg-base-100 p-5 shadow-xs">
            <h3 className="flex items-center gap-2 border-b border-base-200 pb-2 font-display text-sm font-bold text-base-content">
              <FaBuilding className="text-primary" /> {t('specRoomsHeading')}
            </h3>
            <div className="flex flex-col gap-2 text-xs">
              {rooms.map((row, i) => (
                <div
                  key={row.label}
                  className={`flex justify-between ${i < rooms.length - 1 ? 'border-b border-base-200/50 py-1' : 'py-1'}`}
                >
                  <span className="text-base-content/60">{row.label}</span>
                  <span className="font-semibold text-base-content">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {customFields.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-base-200 bg-base-100 p-5 shadow-xs">
            <h3 className="flex items-center gap-2 border-b border-base-200 pb-2 font-display text-sm font-bold text-base-content">
              <FaSliders className="text-primary" /> {t('specCustomHeading')}
            </h3>
            <div className="flex flex-col gap-2 text-xs">
              {customFields.map((row, i) => (
                <div
                  key={row.label}
                  className={`flex justify-between ${i < customFields.length - 1 ? 'border-b border-base-200/50 py-1' : 'py-1'}`}
                >
                  <span className="text-base-content/60">{row.label}</span>
                  <span className="font-semibold text-base-content">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
