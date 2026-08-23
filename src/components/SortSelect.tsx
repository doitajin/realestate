'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import React from 'react'

export const SortSelect = ({ basePath }: { basePath: string }) => {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sp = new URLSearchParams(searchParams.toString())
    sp.set('sort', e.target.value)
    sp.delete('page')
    router.push(`${basePath}?${sp.toString()}`)
  }

  return (
    <div className="relative inline-flex items-center">
      <div className="absolute left-3.5 pointer-events-none text-base-content/50 flex items-center">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="11" y1="5" x2="17" y2="5" /><line x1="11" y1="12" x2="15" y2="12" /><line x1="11" y1="19" x2="13" y2="19" /><polyline points="7 3 3 7 7 11" /><polyline points="3 17 7 13 3 13" /><line x1="3" y1="17" x2="7" y2="17" />
        </svg>
      </div>
      <select 
        className="appearance-none bg-white border border-base-300 rounded-xl py-2 pl-9 pr-9 text-xs font-semibold text-base-content/80 shadow-sm hover:border-primary/50 focus:outline-none focus:border-primary transition-colors cursor-pointer"
        defaultValue={searchParams.get('sort') ?? 'newest'} 
        onChange={handleChange}
        aria-label="Sort properties"
      >
        <option value="newest">Sort by: Newest</option>
        <option value="price-asc">Price: Low to High</option>
        <option value="price-desc">Price: High to Low</option>
        <option value="area-asc">Area: Small to Large</option>
        <option value="area-desc">Area: Large to Small</option>
      </select>
      <div className="absolute right-3 pointer-events-none text-base-content/40 flex items-center">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>
    </div>
  )
}
