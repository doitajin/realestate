'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import React from 'react'

export const SearchFilters = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const params = new URLSearchParams()
    
    formData.forEach((value, key) => {
      if (value) params.append(key, value.toString())
    })
    
    router.push(`/properties/search?${params.toString()}`)
  }

  return (
    <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem', padding: '1rem', background: '#222' }}>
      <input name="location" placeholder="Location" defaultValue={searchParams.get('location') || ''} />
      <input name="minPrice" placeholder="Min Price" type="number" defaultValue={searchParams.get('minPrice') || ''} />
      <input name="maxPrice" placeholder="Max Price" type="number" defaultValue={searchParams.get('maxPrice') || ''} />
      <button type="submit">Search</button>
    </form>
  )
}
