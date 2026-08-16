import { getPayload } from 'payload'
import config from '@/payload.config'
import React from 'react'
import './styles.css'

export default async function HomePage() {
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  // Fetch published properties
  const { docs: properties } = await payload.find({
    collection: 'properties',
    where: {
      status: {
        equals: 'published',
      },
    },
    limit: 6,
  })

  return (
    <div className="home">
      <h1>Featured Properties</h1>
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
