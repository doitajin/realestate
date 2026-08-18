'use client'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

export type SearchBarLocation = {
  id: string
  name: string
}

export const SearchBar = ({
  purpose = 'sale',
  initial,
  locations = [],
}: {
  purpose?: 'sale' | 'rent'
  initial?: Record<string, string>
  locations?: SearchBarLocation[]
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
          Buy
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'rent' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setTab('rent')}
        >
          Rent
        </button>
      </div>
      <div className="search-fields">
        <select name="location" defaultValue={initial?.location ?? ''} className="select select-bordered">
          <option value="">Any location</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <input name="minPrice" type="number" placeholder="Min price" defaultValue={initial?.minPrice ?? ''} className="input input-bordered" />
        <input name="maxPrice" type="number" placeholder="Max price" defaultValue={initial?.maxPrice ?? ''} className="input input-bordered" />
        <select name="bedrooms" defaultValue={initial?.bedrooms ?? ''} className="select select-bordered">
          <option value="">Any beds</option>
          <option value="1">1+</option>
          <option value="2">2+</option>
          <option value="3">3+</option>
          <option value="4">4+</option>
        </select>
        <button type="submit" className="btn btn-primary">
          Search
        </button>
      </div>
    </form>
  )
}
