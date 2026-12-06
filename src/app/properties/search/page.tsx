import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PropertySearchClient } from '@/components/PropertySearchClient'
import { listLocations, listProperties } from '@/lib/repo'
import { toPublicProperty } from '@/lib/security'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Search Properties in Oman',
  description:
    'Filter verified properties in Oman by governorate, price in OMR, bedrooms, furnishing, and interactive OpenStreetMap location.',
}

export default async function PropertiesSearchAliasPage() {
  const [allProperties, locations] = await Promise.all([listProperties(), listLocations()])
  const published = allProperties
    .filter((p) => p.status === 'published' && p.visibility === 'public')
    .map((p) => toPublicProperty(p, null))

  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm">Loading properties...</div>}>
      <PropertySearchClient properties={published} locations={locations} />
    </Suspense>
  )
}
