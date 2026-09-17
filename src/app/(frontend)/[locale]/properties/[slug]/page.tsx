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
import { toPublicAgent, toPublicProperty } from '@/lib/publicDto'
import { canReadDocument, relationshipId } from '@/lib/documentAccess'
import { cachedPropertyDetail } from '@/lib/cachedQueries'

export const dynamic = 'force-dynamic'

type PublicProp = ReturnType<typeof toPublicProperty>

/**
 * Anonymous listing DTO, cached process-wide (tag `properties`). Serves every
 * signed-out visitor; signed-in users additionally get the per-request
 * document overlay below, which honours their role's document access level.
 */
const resolveForUser = cache(
  async (slug: string, locale: string, user: { id: number; role?: string | null }): Promise<PublicProp | null> => {
    const payload = await getPayload({ config: await config })
    const { docs } = await payload.find({
      collection: 'properties',
      where: { and: [
        { slug: { equals: slug } },
        { status: { equals: 'published' } },
        { visibility: { equals: 'public' } },
      ] },
      limit: 1,
      depth: 2,
      locale: locale as any,
      overrideAccess: false,
    })
    const property = docs[0]
    if (!property) return null
    // Keep the listing lookup anonymous even for staff. Only document downloads
    // get the viewer's privileges, never the rest of the public listing/metadata.
    const documentIds = (property.propertyDocuments ?? [])
      .filter((document) => canReadDocument(document.accessLevel, user.role))
      .map((document) => relationshipId(document.file))
      .filter((id): id is string | number => id !== null)
    if (documentIds.length) {
      const files = await payload.find({
        collection: 'media',
        where: { id: { in: documentIds } },
        depth: 0,
        pagination: false,
        limit: 0,
        user,
        overrideAccess: false,
      })
      const byId = new Map(files.docs.map((file) => [String(file.id), file]))
      property.propertyDocuments = property.propertyDocuments?.map((document) => ({
        ...document,
        file: byId.get(String(relationshipId(document.file))) ?? document.file,
      }))
    }
    const dto = toPublicProperty(property, user.role)
    const agentId = relationshipId(property.assignedAgent)
    if (agentId !== null) {
      const agents = await payload.find({
        collection: 'agents',
        where: { user: { equals: agentId } },
        limit: 1,
        depth: 1,
        locale: locale as any,
        overrideAccess: false,
      })
      dto.assignedAgent = toPublicAgent(agents.docs[0])
    }
    return dto
  },
)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const prop = await cachedPropertyDetail(slug, locale)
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
    locale,
  })
}

export default async function PropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const locale = await getLocale()

  const [baseProperty, mapSettings] = await Promise.all([
    cachedPropertyDetail(slug, locale),
    getMapSettings(),
    loadCurrencyConfig(),
  ])

  if (!baseProperty) notFound()

  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())

  // Signed-in visitors may see more property documents than anonymous ones —
  // resolve those per request instead of from the shared cache.
  const property = user ? ((await resolveForUser(slug, locale, user)) ?? baseProperty) : baseProperty

  return (
    <PropertyDetail
      property={property}
      user={user}
      mapSettings={mapSettings}
      slug={slug}
    />
  )
}
