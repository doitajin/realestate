import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import type { Metadata } from 'next'
import { loadCurrencyConfig } from '@/lib/format'
import { getMapSettings } from '@/lib/map/settings'
import { buildPageMetadata } from '@/lib/siteSettings'
import { locText } from '@/lib/i18n-text'
import { PropertyDetail } from '@/components/property/PropertyDetail'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'properties',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    locale: 'en',
  })
  const prop = docs[0]
  if (!prop) return buildPageMetadata({ title: 'Property not found' })
  const title = locText((prop as any).title) || 'Exclusive Property'
  const desc = locText((prop as any).shortDescription) || locText((prop as any).description)
  return buildPageMetadata({
    title,
    description: desc ? desc.slice(0, 160) : undefined,
    path: `/properties/${slug}`,
  })
}

export default async function PropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  await loadCurrencyConfig()

  const { docs } = await payload.find({
    collection: 'properties',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    locale: 'en',
  })

  const property = docs[0]
  if (!property) notFound()

  const mapSettings = await getMapSettings()

  return <PropertyDetail property={property} user={user} mapSettings={mapSettings} slug={slug} />
}
