'use client'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'
import { useTranslations } from 'next-intl'

export type SearchBarLocation = {
  id: string
  name: string
}

export type SearchBarOption = {
  value: string
  label: string
}

export const SearchBar = ({
  purpose = 'sale',
  initial,
  locations = [],
  purposeOptions,
  bedroomOptions,
  currencyCode = 'OMR',
}: {
  purpose?: string
  initial?: Record<string, string>
  locations?: SearchBarLocation[]
  purposeOptions?: SearchBarOption[]
  bedroomOptions?: SearchBarOption[]
  /** Currency code from site settings (e.g. OMR, AED, USD). Defaults to OMR. */
  currencyCode?: string
}) => {
  const t = useTranslations('properties')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const [tab, setTab] = useState<string>(purpose)
  const [locating, setLocating] = useState(false)

  const useMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const params = new URLSearchParams()
        params.set('purpose', tab)
        params.set('lat', String(pos.coords.latitude))
        params.set('lng', String(pos.coords.longitude))
        params.set('radius', '5000')
        router.push(`/properties/search?${params.toString()}`)
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const params = new URLSearchParams()
    params.set('purpose', tab)
    const location = formData.get('location')?.toString().trim()
    const minPrice = formData.get('minPrice')?.toString().trim()
    const maxPrice = formData.get('maxPrice')?.toString().trim()
    const bedrooms = formData.get('bedrooms')?.toString().trim()
    if (location) params.set('location', location)
    if (minPrice) params.set('minPrice', minPrice)
    if (maxPrice) params.set('maxPrice', maxPrice)
    if (bedrooms) params.set('bedrooms', bedrooms)
    router.push(`/properties/search?${params.toString()}`)
  }

  const defaultPurposes: SearchBarOption[] = [
    { value: 'sale', label: t('forSale') },
    { value: 'rent', label: t('forRent') },
  ]
  const defaultBedrooms: SearchBarOption[] = [
    { value: '', label: t('anyBeds') },
    { value: '1', label: '1+' },
    { value: '2', label: '2+' },
    { value: '3', label: '3+' },
    { value: '4', label: '4+' },
    { value: '5', label: '5+' },
  ]
  const _purposes = purposeOptions ?? defaultPurposes
  const _bedrooms = bedroomOptions ?? defaultBedrooms

  return (
    <form
      onSubmit={handleSearch}
      data-testid="search-bar"
      className="card bg-base-100 shadow-sm ring-1 ring-base-300/60"
    >
      <div className="card-body gap-3">
        <div className="tabs tabs-box bg-base-200/60 p-1 rounded-2xl w-fit">
          {_purposes.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`tab text-sm font-semibold rounded-xl transition-all ${
                tab === opt.value ? 'tab-active bg-base-100 shadow-sm text-primary' : 'text-base-content/70'
              }`}
              onClick={() => setTab(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
          <div className="sm:col-span-2 xl:col-span-1">
            <label htmlFor="search-location" className="sr-only">{t('locationLabel')}</label>
            <select
              id="search-location"
              name="location"
              defaultValue={initial?.location ?? ''}
              className="select select-sm select-bordered w-full"
            >
              <option value="">{t('locationLabel')}</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
          <input
            name="minPrice"
            type="number"
            placeholder={`${tCommon('min')} (${currencyCode})`}
            defaultValue={initial?.minPrice ?? ''}
            className="input input-sm input-bordered w-full xl:col-span-1"
          />
          <input
            name="maxPrice"
            type="number"
            placeholder={`${tCommon('max')} (${currencyCode})`}
            defaultValue={initial?.maxPrice ?? ''}
            className="input input-sm input-bordered w-full xl:col-span-1"
          />
          <div className="sm:col-span-2 xl:col-span-1">
            <label htmlFor="search-bedrooms" className="sr-only">{t('anyBeds')}</label>
            <select
              id="search-bedrooms"
              name="bedrooms"
              defaultValue={initial?.bedrooms ?? ''}
              className="select select-sm select-bordered w-full"
            >
              {_bedrooms.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-sm btn-primary w-full sm:col-span-2 xl:col-span-1 xl:w-auto">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            {tCommon('search')}
          </button>
        </div>

        <div className="flex justify-end">
          <button type="button" className="btn btn-outline btn-sm" onClick={useMyLocation} disabled={locating}>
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
      </div>
    </form>
  )
}