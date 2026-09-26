'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { pickLocalized } from '@/i18n/localized'
import { useLocale } from 'next-intl'

export interface FilterPanelOption {
  value: string
  label: string
}

export const FilterPanel = ({
  types,
  locations,
  purposeOptions,
  bedroomOptions,
  furnishingOptions,
  params,
}: {
  types: any[]
  locations: any[]
  purposeOptions?: FilterPanelOption[]
  bedroomOptions?: FilterPanelOption[]
  furnishingOptions?: FilterPanelOption[]
  params: Record<string, string>
}) => {
  const t = useTranslations('properties')
  const tCommon = useTranslations('common')
  const tFurn = useTranslations('furnished')
  const locale = useLocale()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(false)
  const [radiusM, setRadiusM] = useState<number>(params.radius ? Number(params.radius) : 5000)
  const [locating, setLocating] = useState(false)

  const defaultPurposes: FilterPanelOption[] = [
    { value: 'sale', label: t('forSale') },
    { value: 'rent', label: t('forRent') },
  ]
  const defaultBedrooms: FilterPanelOption[] = [
    { value: '', label: t('any') },
    { value: '1', label: '1+' },
    { value: '2', label: '2+' },
    { value: '3', label: '3+' },
    { value: '4', label: '4+' },
    { value: '5', label: '5+' },
  ]
  const defaultFurnishing: FilterPanelOption[] = [
    { value: '', label: tFurn('any') },
    { value: 'unfurnished', label: tFurn('no') },
    { value: 'semi_furnished', label: tFurn('partial') },
    { value: 'fully_furnished', label: tFurn('yes') },
  ]

  const _purposes = purposeOptions ?? defaultPurposes
  const _bedrooms = bedroomOptions ?? defaultBedrooms
  const _furnishing = furnishingOptions ?? defaultFurnishing

  const apply = (updates: Record<string, string>) => {
    const sp = new URLSearchParams(searchParams.toString())
    Object.entries(updates).forEach(([k, v]) => {
      if (v) sp.set(k, v)
      else sp.delete(k)
    })
    sp.delete('page')
    router.push(`/properties/search?${sp.toString()}`)
  }

  const useMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        apply({
          lat: String(pos.coords.latitude),
          lng: String(pos.coords.longitude),
          radius: String(radiusM),
        })
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  const nameOf = (n: any) => pickLocalized(n as any, locale)
  const areas = locations.filter((l) => l.type === 'area' || l.type === 'city' || l.type === 'neighborhood' || l.type === 'governorate')
  const activePurpose = params.purpose ?? 'sale'

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        className="flex mb-4 w-full btn btn-sm bg-base-100 justify-between shadow-sm lg:!hidden"
        onClick={() => setOpen(!open)}
      >
        <span className="flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" /><line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" /><line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" /><line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" />
          </svg>
          {open ? tCommon('viewLess') : tCommon('viewMore')}
        </span>
        <span className="text-xs text-primary font-bold">{t('filters')}</span>
      </button>

      {open && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-xs transition-opacity"
          onClick={() => setOpen(false)}
        />
      )}

      <aside className={`
        bg-base-100 rounded-2xl border border-base-200
        ${open
          ? 'fixed top-0 right-0 z-50 h-full w-full max-w-sm p-3 overflow-y-auto !block shadow-2xl'
          : 'hidden lg:block'
        }
        lg:sticky lg:top-4 lg:p-6 transition-all duration-300
      `}>
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-base-200">
          <h3 className="text-lg font-bold text-base-content flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            {t('filters')}
          </h3>
          <div className="flex items-center gap-3">
            {(params.propertyType || params.location || params.minPrice || params.maxPrice || params.bedrooms || params.furnished || params.purpose) && (
              <button
                className="text-xs font-bold text-primary hover:underline"
                onClick={() => router.push('/properties/search')}
              >
                {tCommon('reset')}
              </button>
            )}
            <button
              type="button"
              className="lg:!hidden btn btn-ghost btn-circle btn-sm"
              aria-label={tCommon('close')}
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <fieldset className="fieldset !m-0">
            <legend className="fieldset-legend text-xs font-bold uppercase tracking-wider text-base-content/60">{t('purpose')}</legend>
            <div className="join w-full bg-base-200 p-1 rounded-xl">
              {_purposes.map((opt) => {
                const isActive = activePurpose === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`join-item flex-1 btn btn-sm ${isActive ? 'btn-primary shadow-sm' : 'btn-ghost'}`}
                    onClick={() => apply({ purpose: opt.value })}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="fieldset !m-0">
            <legend id="fp-location-label" className="fieldset-legend text-xs font-bold uppercase tracking-wider text-base-content/60">{t('locationLabel')}</legend>
            <select
              aria-labelledby="fp-location-label"
              defaultValue={params.location ?? ''}
              onChange={(e) => apply({ location: e.target.value })}
              className="select select-sm select-bordered w-full"
            >
              <option value="">{t('any')}</option>
              {areas.map((l) => (
                <option key={l.id} value={l.id}>
                  {nameOf(l.name)}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset className="fieldset !m-0">
            <legend id="fp-type-label" className="fieldset-legend text-xs font-bold uppercase tracking-wider text-base-content/60">{t('type')}</legend>
            <select
              aria-labelledby="fp-type-label"
              defaultValue={params.propertyType ?? ''}
              onChange={(e) => apply({ propertyType: e.target.value })}
              className="select select-sm select-bordered w-full"
            >
              <option value="">{t('any')}</option>
              {types.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {nameOf(tp.name)}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset className="fieldset !m-0">
            <legend className="fieldset-legend text-xs font-bold uppercase tracking-wider text-base-content/60">{t('priceRange')}</legend>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                defaultValue={params.minPrice ?? ''}
                onBlur={(e) => apply({ minPrice: e.target.value })}
                placeholder={tCommon('min')}
                className="input input-sm input-bordered w-full"
              />
              <input
                type="number"
                defaultValue={params.maxPrice ?? ''}
                onBlur={(e) => apply({ maxPrice: e.target.value })}
                placeholder={tCommon('max')}
                className="input input-sm input-bordered w-full"
              />
            </div>
          </fieldset>

          <fieldset className="fieldset !m-0">
            <legend className="fieldset-legend text-xs font-bold uppercase tracking-wider text-base-content/60">{t('bedrooms')}</legend>
            <div className="flex flex-wrap gap-1.5">
              {_bedrooms.map((opt) => {
                const isSelected = (params.bedrooms ?? '') === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`btn btn-xs ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => apply({ bedrooms: opt.value })}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="fieldset !m-0">
            <legend id="fp-furnished-label" className="fieldset-legend text-xs font-bold uppercase tracking-wider text-base-content/60">{t('furnished')}</legend>
            <select
              aria-labelledby="fp-furnished-label"
              defaultValue={params.furnished ?? ''}
              onChange={(e) => apply({ furnished: e.target.value })}
              className="select select-sm select-bordered w-full"
            >
              {_furnishing.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset className="fieldset !m-0">
            <legend className="fieldset-legend text-xs font-bold uppercase tracking-wider text-base-content/60">{t('nearMe')}</legend>
            <div className="flex flex-col gap-2">
              <select
                value={radiusM}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setRadiusM(v)
                  if (params.lat && params.lng) apply({ radius: String(v) })
                }}
                className="select select-sm select-bordered w-full"
                aria-label={t('radius')}
              >
                <option value={1000}>1 km</option>
                <option value={5000}>5 km</option>
                <option value={10000}>10 km</option>
                <option value={25000}>25 km</option>
                <option value={50000}>50 km</option>
              </select>
              <button
                type="button"
                className={`btn btn-sm ${params.lat && params.lng ? 'btn-primary' : 'btn-outline'}`}
                onClick={useMyLocation}
                disabled={locating}
              >
                {locating ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
                  </svg>
                )}
                {t('useMyLocation')}
              </button>
            </div>
          </fieldset>

          <button
            type="button"
            className="w-full mt-2 btn btn-sm btn-primary"
            onClick={() => router.push(`/properties/search?${new URLSearchParams(searchParams.toString()).toString()}`)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            {t('applyFilters')}
          </button>
        </div>
      </aside>
    </>
  )
}
