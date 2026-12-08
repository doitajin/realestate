'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Search, MapPin, BedDouble, Crosshair, ChevronDown, Coins } from 'lucide-react'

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
  const [tab, setTab] = useState<string>(initial?.purpose ?? purpose)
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
    { value: '1', label: '1+ Beds' },
    { value: '2', label: '2+ Beds' },
    { value: '3', label: '3+ Beds' },
    { value: '4', label: '4+ Beds' },
    { value: '5', label: '5+ Beds' },
  ]
  const _purposes = purposeOptions && purposeOptions.length > 0 ? purposeOptions : defaultPurposes
  const _bedrooms = bedroomOptions && bedroomOptions.length > 0 ? bedroomOptions : defaultBedrooms

  return (
    <form
      onSubmit={handleSearch}
      data-testid="search-bar"
      className="card bg-base-100/95 shadow-xl border border-base-200/80 rounded-2xl md:rounded-3xl backdrop-blur-md transition-all hover:border-primary/30"
    >
      <div className="card-body p-4 sm:p-6 lg:p-7 gap-4 sm:gap-5">
        {/* Top Control Bar: Purpose Tabs + Geolocation Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-200/60 pb-3 sm:pb-4">
          {/* Purpose Tabs Segmented Control */}
          <div className="inline-flex items-center rounded-xl bg-base-200/70 p-1 border border-base-300/40 gap-1">
            {_purposes.map((opt) => {
              const active = tab === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTab(opt.value)}
                  className={`px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 whitespace-nowrap ${
                    active
                      ? 'bg-primary text-primary-content shadow-sm'
                      : 'text-base-content/70 hover:text-base-content hover:bg-base-100/60'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>

          {/* Quick Geolocation Action */}
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            className="btn btn-ghost btn-sm gap-2 text-xs font-medium text-base-content/70 hover:text-primary hover:bg-primary/10 rounded-lg transition-all"
            title={t('useMyLocation')}
          >
            {locating ? (
              <span className="loading loading-spinner loading-xs text-primary" />
            ) : (
              <Crosshair className="h-4 w-4 text-primary shrink-0" />
            )}
            <span className="hidden xs:inline sm:inline">{t('useMyLocation')}</span>
          </button>
        </div>

        {/* Inputs Layout: Responsive from Mobile (1-col) to Tablet (2-col) to Desktop (1-row) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-4 items-center">
          {/* Location Select (Mobile: full, Tablet: 2-col, Desktop: 4-cols) */}
          <div className="sm:col-span-2 lg:col-span-4 relative">
            <label htmlFor="search-location" className="sr-only">
              {t('locationLabel')}
            </label>
            <div className="relative flex items-center">
              <MapPin className="pointer-events-none absolute start-3.5 h-4 w-4 text-primary/70 shrink-0" />
              <select
                id="search-location"
                name="location"
                defaultValue={initial?.location ?? ''}
                className="select select-bordered h-12 w-full ps-10 pe-9 text-sm font-medium bg-base-100 border-base-300 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-xl transition-all"
              >
                <option value="">{t('locationLabel')}</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Price Range: Min & Max (Mobile: 2-col side-by-side, Tablet: 2-col, Desktop: 4-cols split 2/2) */}
          <div className="sm:col-span-2 lg:col-span-4 grid grid-cols-2 gap-2 sm:gap-3">
            <div className="relative flex items-center">
              <input
                id="search-min-price"
                name="minPrice"
                type="number"
                min="0"
                step="50"
                placeholder={`${tCommon('min')} (${currencyCode})`}
                defaultValue={initial?.minPrice ?? ''}
                className="input input-bordered h-12 w-full text-xs sm:text-sm font-medium bg-base-100 border-base-300 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-xl transition-all px-3"
              />
            </div>
            <div className="relative flex items-center">
              <input
                id="search-max-price"
                name="maxPrice"
                type="number"
                min="0"
                step="50"
                placeholder={`${tCommon('max')} (${currencyCode})`}
                defaultValue={initial?.maxPrice ?? ''}
                className="input input-bordered h-12 w-full text-xs sm:text-sm font-medium bg-base-100 border-base-300 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-xl transition-all px-3"
              />
            </div>
          </div>

          {/* Bedrooms Select (Mobile: full, Tablet: 1-col, Desktop: 2-cols) */}
          <div className="sm:col-span-1 lg:col-span-2 relative">
            <label htmlFor="search-bedrooms" className="sr-only">
              {t('anyBeds')}
            </label>
            <div className="relative flex items-center">
              <BedDouble className="pointer-events-none absolute start-3.5 h-4 w-4 text-base-content/50 shrink-0" />
              <select
                id="search-bedrooms"
                name="bedrooms"
                defaultValue={initial?.bedrooms ?? ''}
                className="select select-bordered h-12 w-full ps-10 pe-9 text-sm font-medium bg-base-100 border-base-300 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-xl transition-all"
              >
                {_bedrooms.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search Button (Mobile: full, Tablet: 1-col, Desktop: 2-cols) */}
          <div className="sm:col-span-1 lg:col-span-2">
            <button
              type="submit"
              className="btn btn-primary h-12 w-full rounded-xl text-sm font-bold shadow-md hover:shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <Search className="h-4 w-4 shrink-0 stroke-[2.5]" />
              <span>{tCommon('search')}</span>
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}