'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { useState } from 'react'

export const FilterPanel = ({
  types,
  locations,
  params,
}: {
  types: any[]
  locations: any[]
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

  const areas = locations.filter((l) => l.type === 'area' || l.type === 'city' || l.type === 'neighborhood')

  return (
    <aside className={`filter-panel ${open ? 'open' : ''}`}>
      <div className="filter-head">
        <h2>Filters</h2>
        <button className="btn btn-ghost btn-sm mobile-only" onClick={() => setOpen((o) => !o)}>
          {open ? 'Hide' : 'Show'} filters
        </button>
      </div>
      <div className="filter-body">
        <label>
          Property Type
          <select
            defaultValue={params.propertyType ?? ''}
            onChange={(e) => apply({ propertyType: e.target.value })}
            className="select select-bordered w-full"
          >
            <option value="">All types</option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {nameOf(t.name)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Location
          <select
            defaultValue={params.location ?? ''}
            onChange={(e) => apply({ location: e.target.value })}
            className="select select-bordered w-full"
          >
            <option value="">All locations</option>
            {areas.map((l) => (
              <option key={l.id} value={l.id}>
                {nameOf(l.name)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Min Price
          <input
            type="number"
            defaultValue={params.minPrice ?? ''}
            onBlur={(e) => apply({ minPrice: e.target.value })}
            placeholder="Min"
            className="input input-bordered w-full"
          />
        </label>

        <label>
          Max Price
          <input
            type="number"
            defaultValue={params.maxPrice ?? ''}
            onBlur={(e) => apply({ maxPrice: e.target.value })}
            placeholder="Max"
            className="input input-bordered w-full"
          />
        </label>

        <label>
          Bedrooms
          <select defaultValue={params.bedrooms ?? ''} onChange={(e) => apply({ bedrooms: e.target.value })} className="select select-bordered w-full">
            <option value="">Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
        </label>

        <label>
          Furnishing
          <select
            defaultValue={params.furnished ?? ''}
            onChange={(e) => apply({ furnished: e.target.value })}
            className="select select-bordered w-full"
          >
            <option value="">Any</option>
            <option value="unfurnished">Unfurnished</option>
            <option value="semi_furnished">Semi Furnished</option>
            <option value="fully_furnished">Fully Furnished</option>
          </select>
        </label>

        <button
          className="btn btn-ghost btn-sm"
          onClick={() => router.push('/properties/search')}
        >
          Clear filters
        </button>
      </div>
    </aside>
  )
}
