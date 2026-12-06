import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LocationDetailClient } from '@/components/EntityPagesClient'
import { listLocations, listProperties } from '@/lib/repo'
import { decodeSlug, toPublicProperty } from '@/lib/security'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const decoded = decodeSlug(slug)
  const locations = await listLocations()
  const location = locations.find((l) => l.slug === decoded)
  if (!location) return { title: 'Location Not Found' }
  return {
    title: `Properties in ${location.name.en}`,
    description: location.description.en,
  }
}

export default async function LocationDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const decoded = decodeSlug(slug)
  const [locations, allProperties] = await Promise.all([listLocations(), listProperties()])
  const location = locations.find((l) => l.slug === decoded)
  if (!location) notFound()

  const properties = allProperties
    .filter(
      (p) =>
        p.status === 'published' &&
        p.visibility === 'public' &&
        (p.locationId === location.id ||
          (location.slug === 'muscat' && p.locationId >= 40 && p.locationId <= 48)),
    )
    .map((p) => toPublicProperty(p, null))

  return <LocationDetailClient location={location} properties={properties} />
}
