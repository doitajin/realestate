import { cache } from 'react'
import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import type { Metadata } from 'next'
import { loadCurrencyConfig } from '@/lib/format'
import { getMapSettings } from '@/lib/map/settings'
import { buildPageMetadata, extractEntitySeo } from '@/lib/siteSettings'
import { locText } from '@/lib/i18n-text'
import { PropertyDetail } from '@/components/property/PropertyDetail'
import { getLocale } from 'next-intl/server'

export const dynamic = 'force-dynamic'

const getProperty = cache(async (slug: string, locale: string) => {
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'properties',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    locale: locale as any,
  })
  return docs[0] ?? null
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const prop = await getProperty(slug, locale)
  if (!prop) return buildPageMetadata({ title: 'Property not found' })
  const seo = extractEntitySeo(prop)
  const fallbackTitle = locText((prop as any).title, locale) || 'Exclusive Property'
  const title = seo.title || fallbackTitle
  const description = (seo.description || locText((prop as any).description, locale))?.slice(0, 160)
  return buildPageMetadata({
    title,
    description: description || undefined,
    image: seo.image,
    path: `/properties/${slug}`,
  })
}

export default async function PropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const locale = await getLocale()

  const [payload, property, mapSettings] = await Promise.all([
    getPayload({ config: await config }),
    getProperty(slug, locale),
    getMapSettings(),
    loadCurrencyConfig(),
  ])

  if (!property) notFound()

  const { user } = await authenticate(payload, await headers())

  return <PropertyDetail property={property} user={user} mapSettings={mapSettings} slug={slug} />
}
