'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { useState } from 'react'

export interface FilterPanelOption {
  value: string
  label: string
}

export const FilterPanel = ({
  types,
  locations,
  purposeOptions = [
    { value: 'sale', label: 'For Sale' },
    { value: 'rent', label: 'For Rent' },
  ],
  bedroomOptions = [
    { value: '', label: 'Any' },
    { value: '1', label: '1+' },
    { value: '2', label: '2+' },
    { value: '3', label: '3+' },
    { value: '4', label: '4+' },
    { value: '5', label: '5+' },
  ],
  furnishingOptions = [
    { value: '', label: 'Any Furnishing' },
    { value: 'unfurnished', label: 'Unfurnished' },
    { value: 'semi_furnished', label: 'Semi Furnished' },
    { value: 'fully_furnished', label: 'Fully Furnished' },
  ],
  params,
}: {
  types: any[]
  locations: any[]
  purposeOptions?: FilterPanelOption[]
  bedroomOptions?: FilterPanelOption[]
  furnishingOptions?: FilterPanelOption[]
  params: Record<string, string>
}) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(false)

  const apply = (updates: Record<string, string>) => {
    const sp = new URLSearchParams(searchParams.toString())
    Object.entries(updates).forEach(([k, v]) => {
      if (v) sp.set(k, v)
      else sp.delete(k)
    })
    sp.delete('page')
    router.push(`/properties/search?${sp.toString()}`)
  }

  const nameOf = (n: any) => (typeof n === 'string' ? n : n?.en ?? '')
  const areas = locations.filter((l) => l.type === 'area' || l.type === 'city' || l.type === 'neighborhood' || l.type === 'governorate')
  const activePurpose = params.purpose ?? 'sale'

  return (
    <>
      <button
        className="lg:hidden mb-4 w-full py-3 px-4 bg-white border border-base-200 rounded-xl font-bold flex items-center justify-between shadow-sm text-base-content"
        onClick={() => setOpen(!open)}
      >
        <span className="flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" /><line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" /><line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" /><line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" />
          </svg>
          {open ? 'Hide Search Filters' : 'Show Search Filters'}
        </span>
        <span className="text-xs text-primary font-bold">Configure</span>
      </button>

      {open && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-xs transition-opacity"
          onClick={() => setOpen(false)}
        />
      )}

      <aside className={`
        filter-panel bg-white
        ${open
          ? 'fixed top-0 right-0 z-50 h-full w-full max-w-sm p-6 overflow-y-auto block shadow-2xl border-l border-base-200'
          : 'hidden lg:block'
        }
        lg:sticky lg:top-4 lg:z-0 lg:h-auto lg:w-auto lg:max-w-none lg:shadow-sm lg:rounded-2xl lg:p-6 lg:border lg:border-base-200 lg:overflow-y-visible
        transition-all duration-300
      `}>
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-base-200">
          <h2 className="text-lg font-bold text-base-content flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            Search
          </h2>
          <div className="flex items-center gap-3">
            {(params.propertyType || params.location || params.minPrice || params.maxPrice || params.bedrooms || params.furnished || params.purpose) && (
              <button
                className="text-xs font-bold text-primary hover:underline"
                onClick={() => router.push('/properties/search')}
              >
                Reset all
              </button>
            )}
            <button
              type="button"
              className="md:hidden lg:hidden btn btn-ghost btn-circle btn-sm text-base-content hover:bg-base-200"
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          {/* Purpose Tabs */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-base-content/60">Listing Type</label>
            <div className="flex flex-wrap gap-1.5 bg-base-100 p-1 rounded-xl border border-base-200">
              {purposeOptions.map((opt) => {
                const isActive = activePurpose === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`flex-1 min-w-[70px] py-2 text-xs font-bold rounded-lg transition-all ${isActive ? 'bg-[#0f5132] text-white shadow-sm' : 'text-base-content/70 hover:text-base-content'
                      }`}
                    onClick={() => apply({ purpose: opt.value })}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Location */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-base-content/60">Location / Area</label>
            <select
              defaultValue={params.location ?? ''}
              onChange={(e) => apply({ location: e.target.value })}
              className="w-full text-sm font-medium py-2.5 px-3 bg-base-100 border border-base-300 rounded-xl focus:outline-none focus:border-primary transition-colors text-base-content"
            >
              <option value="">All Locations in Oman</option>
              {areas.map((l) => (
                <option key={l.id} value={l.id}>
                  {nameOf(l.name)}
                </option>
              ))}
            </select>
          </div>

          {/* Property Type */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-base-content/60">Property Type</label>
            <select
              defaultValue={params.propertyType ?? ''}
              onChange={(e) => apply({ propertyType: e.target.value })}
              className="w-full text-sm font-medium py-2.5 px-3 bg-base-100 border border-base-300 rounded-xl focus:outline-none focus:border-primary transition-colors text-base-content"
            >
              <option value="">All Property Types</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {nameOf(t.name)}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-base-content/60">Price Range</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                defaultValue={params.minPrice ?? ''}
                onBlur={(e) => apply({ minPrice: e.target.value })}
                placeholder="Min Price"
                className="w-full text-sm font-medium py-2 px-3 bg-base-100 border border-base-300 rounded-xl focus:outline-none focus:border-primary transition-colors text-base-content"
              />
              <input
                type="number"
                defaultValue={params.maxPrice ?? ''}
                onBlur={(e) => apply({ maxPrice: e.target.value })}
                placeholder="Max Price"
                className="w-full text-sm font-medium py-2 px-3 bg-base-100 border border-base-300 rounded-xl focus:outline-none focus:border-primary transition-colors text-base-content"
              />
            </div>
          </div>

          {/* Bedrooms */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-base-content/60">Bedrooms</label>
            <div className="flex flex-wrap gap-1.5">
              {bedroomOptions.map((opt) => {
                const isSelected = (params.bedrooms ?? '') === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`flex-1 min-w-[42px] py-2 px-2 text-xs font-bold rounded-lg border transition-all ${isSelected
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-base-100 text-base-content/80 border-base-300 hover:border-primary/50'
                      }`}
                    onClick={() => apply({ bedrooms: opt.value })}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Furnishing */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-base-content/60">Furnishing</label>
            <select
              defaultValue={params.furnished ?? ''}
              onChange={(e) => apply({ furnished: e.target.value })}
              className="w-full text-sm font-medium py-2.5 px-3 bg-base-100 border border-base-300 rounded-xl focus:outline-none focus:border-primary transition-colors text-base-content"
            >
              {furnishingOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="w-full mt-2 py-3 px-4 bg-[#0f5132] hover:bg-[#0c4228] text-white font-bold rounded-xl shadow-md transition-all text-sm flex items-center justify-center gap-2"
            onClick={() => router.push(`/properties/search?${new URLSearchParams(searchParams.toString()).toString()}`)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            Apply Filters
          </button>
        </div>
      </aside>
    </>
  )
}
