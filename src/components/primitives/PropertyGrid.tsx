import React from 'react'
import { PropertyCard } from '@/components/PropertyCard'
import type { PublicPropertyDTO } from '@/services/property.types'

export function PropertyGrid({
  properties,
  brand,
  empty,
  className = '',
}: {
  properties: PublicPropertyDTO[]
  brand?: { companyName?: string; logoUrl?: string | null }
  empty?: React.ReactNode
  className?: string
}) {
  if (properties.length === 0) {
    return <>{empty ?? null}</>
  }
  return (
    <div className={`grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
      {properties.map((p) => (
        <PropertyCard key={p.id} property={p} brand={brand} />
      ))}
    </div>
  )
}
