import { getPayload } from 'payload'
import config from '@/payload.config'
import React from 'react'
import { SearchFilters } from '@/components/SearchFilters'

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    location?: string
    minPrice?: string
    maxPrice?: string
    type?: string
  }>
}) {
  const params = await searchParams
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  const where: any = { status: { equals: 'published' } }

  if (params.location) where.location = { equals: params.location }
  if (params.type) where.propertyType = { equals: params.type }
  if (params.minPrice || params.maxPrice) {
    where.price = {}
    if (params.minPrice) where.price.greater_than_equal = Number(params.minPrice)
    if (params.maxPrice) where.price.less_than_equal = Number(params.maxPrice)
  }

  const { docs: properties } = await payload.find({
    collection: 'properties',
    where,
  })

  return (
    <div className="search-page">
      <h1>Search Results</h1>
      <SearchFilters />
      <div className="property-grid">
        {properties.map((property) => (
          <div key={property.id} className="property-card">
            <h2>{property.title}</h2>
            <p>Price: {property.price}</p>
            <a href={`/properties/${property.slug}`}>View Details</a>
          </div>
        ))}
      </div>
    </div>
  )
}
