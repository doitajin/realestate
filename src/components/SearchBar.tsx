'use client'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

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
  purposeOptions = [
    { value: 'sale', label: 'Buy Properties' },
    { value: 'rent', label: 'Rent Properties' },
  ],
  bedroomOptions = [
    { value: '', label: 'Any Bedrooms' },
    { value: '1', label: '1+ Bedroom' },
    { value: '2', label: '2+ Bedrooms' },
    { value: '3', label: '3+ Bedrooms' },
    { value: '4', label: '4+ Bedrooms' },
    { value: '5', label: '5+ Bedrooms' },
  ],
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
  const router = useRouter()
  const [tab, setTab] = useState<string>(purpose)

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

  const tabLabel = (opt: SearchBarOption) => {
    if (opt.label.toLowerCase().includes('properties') || opt.label.toLowerCase().includes('for')) {
      return opt.label
    }
    if (opt.value === 'sale') return 'Buy Properties'
    if (opt.value === 'rent') return 'Rent Properties'
    if (opt.value === 'lease') return 'Lease Properties'
    return `${opt.label} Properties`
  }

  return (
    <form onSubmit={handleSearch} className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
      <div className="card-body gap-3">
        <div className="tabs tabs-box bg-base-200/60 p-1 rounded-2xl w-fit">
          {purposeOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`tab text-sm font-semibold rounded-xl transition-all ${
                tab === opt.value ? 'tab-active bg-base-100 shadow-sm text-primary' : 'text-base-content/70'
              }`}
              onClick={() => setTab(opt.value)}
            >
              {tabLabel(opt)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
          <select
            name="location"
            defaultValue={initial?.location ?? ''}
            className="select select-bordered w-full sm:col-span-2 xl:col-span-1"
          >
            <option value="">All Locations in Oman</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <input
            name="minPrice"
            type="number"
            placeholder={`Min Price (${currencyCode})`}
            defaultValue={initial?.minPrice ?? ''}
            className="input input-bordered w-full xl:col-span-1"
          />
          <input
            name="maxPrice"
            type="number"
            placeholder={`Max Price (${currencyCode})`}
            defaultValue={initial?.maxPrice ?? ''}
            className="input input-bordered w-full xl:col-span-1"
          />
          <select
            name="bedrooms"
            defaultValue={initial?.bedrooms ?? ''}
            className="select select-bordered w-full sm:col-span-2 xl:col-span-1"
          >
            {bedroomOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.value === ''
                  ? (opt.label.includes('Bed') ? opt.label : 'Any Bedrooms')
                  : (opt.label.includes('Bed') ? opt.label : `${opt.label} ${Number(opt.value) === 1 ? 'Bedroom' : 'Bedrooms'}`)}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary w-full sm:col-span-2 xl:col-span-1 xl:w-auto">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            Search
          </button>
        </div>
      </div>
    </form>
  )
}
