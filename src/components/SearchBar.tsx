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
  purpose?: 'sale' | 'rent'
  initial?: Record<string, string>
  locations?: SearchBarLocation[]
  bedroomOptions?: SearchBarOption[]
  /** Currency code from site settings (e.g. OMR, AED, USD). Defaults to OMR. */
  currencyCode?: string
}) => {
  const router = useRouter()
  const [tab, setTab] = useState<'sale' | 'rent'>(purpose)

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

  return (
    <form className="search-bar" onSubmit={handleSearch}>
      <div className="search-tabs">
        <button
          type="button"
          className={`btn btn-sm ${tab === 'sale' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setTab('sale')}
        >
          Buy Properties
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'rent' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setTab('rent')}
        >
          Rent Properties
        </button>
      </div>
      <div className="search-fields">
        <div style={{ position: 'relative', flex: '1 1 180px', display: 'flex', alignItems: 'center' }}>
          <select name="location" defaultValue={initial?.location ?? ''} className="select select-bordered" style={{ width: '100%' }}>
            <option value="">All Locations in Oman</option>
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
          placeholder={`Min Price (${currencyCode})`}
          defaultValue={initial?.minPrice ?? ''}
          className="input input-bordered"
        />
        <input
          name="maxPrice"
          type="number"
          placeholder={`Max Price (${currencyCode})`}
          defaultValue={initial?.maxPrice ?? ''}
          className="input input-bordered"
        />
        <select name="bedrooms" defaultValue={initial?.bedrooms ?? ''} className="select select-bordered">
          {bedroomOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.value === ''
                ? (opt.label.includes('Bed') ? opt.label : 'Any Bedrooms')
                : (opt.label.includes('Bed') ? opt.label : `${opt.label} ${Number(opt.value) === 1 ? 'Bedroom' : 'Bedrooms'}`)}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          Search
        </button>
      </div>
    </form>
  )
}
