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
    <select className="sort-select" defaultValue={searchParams.get('sort') ?? 'newest'} onChange={handleChange}>
      <option value="newest">Newest</option>
      <option value="price-asc">Price: Low → High</option>
      <option value="price-desc">Price: High → Low</option>
      <option value="area-asc">Area: Low → High</option>
      <option value="area-desc">Area: High → Low</option>
    </select>
  )
}
