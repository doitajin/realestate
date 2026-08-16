import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import React from 'react'
import { headers } from 'next/headers'
import { EnquiryForm } from '@/components/EnquiryForm'

export default async function PropertyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  
  // Get authenticated user
  const { user } = await payload.auth({ headers: await headers() })

  const { docs: properties } = await payload.find({
    collection: 'properties',
    where: {
      slug: {
        equals: slug,
      },
    },
    limit: 1,
  })

  const property = properties[0]

  if (!property) {
    notFound()
  }

  return (
    <div className="property-detail">
      <h1>{property.title}</h1>
      <p>Price: {property.price}</p>
      
      {user ? (
        <EnquiryForm propertyId={property.id} />
      ) : (
        <p><a href="/login">Log in</a> to submit an enquiry.</p>
      )}
    </div>
  )
}