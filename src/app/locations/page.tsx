import type { Metadata } from 'next'
import { LocationsGridClient } from '@/components/EntityPagesClient'
import { listLocations, listProperties } from '@/lib/repo'
import { toPublicProperty } from '@/lib/security'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Prime Locations & Governorates in Oman',
  description:
    'Browse Oman’s leading real estate destinations including Al Mouj Muscat, Muscat Hills, Shatti Al Qurum, Qurum Heights, and Jebel Sifah.',
}

export default async function LocationsPage() {
  const [locations, allProperties] = await Promise.all([listLocations(), listProperties()])
  const published = allProperties
    .filter((p) => p.status === 'published' && p.visibility === 'public')
    .map((p) => toPublicProperty(p, null))
  return <LocationsGridClient locations={locations} properties={published} />
}
