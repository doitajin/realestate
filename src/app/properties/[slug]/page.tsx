import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { PropertyDetailClient } from '@/components/PropertyDetailClient'
import {
  findPropertyBySlug,
  findUserById,
  listAgents,
  listDevelopers,
  listProjects,
  listProperties,
  listReviews,
} from '@/lib/repo'
import {
  SESSION_COOKIE_NAME,
  type SessionPayload,
  decodeSlug,
  toPublicProperty,
  verifyToken,
} from '@/lib/security'
import type { UserRole } from '@/lib/types'

export const dynamic = 'force-dynamic'

async function getServerSessionRole(): Promise<UserRole | null> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value
  const payload = verifyToken<SessionPayload>(raw)
  if (!payload || typeof payload.uid !== 'number') return null
  const user = await findUserById(payload.uid)
  if (!user || user.status !== 'active' || user.sessionVersion !== payload.sv) return null
  return user.role
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const decoded = decodeSlug(slug)
  const property = await findPropertyBySlug(decoded)
  if (!property) {
    return { title: 'Property Not Found' }
  }
  return {
    title: `${property.title.en} (${property.reference})`,
    description: property.shortDescription.en,
    openGraph: {
      title: property.title.en,
      description: property.shortDescription.en,
      type: 'article',
    },
  }
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const decoded = decodeSlug(slug)
  const [property, role] = await Promise.all([findPropertyBySlug(decoded), getServerSessionRole()])

  const isStaffOrAgent = role === 'agent' || role === 'admin' || role === 'super_admin'
  if (!property || (!isStaffOrAgent && (property.status !== 'published' || property.visibility !== 'public'))) {
    notFound()
  }

  const [agents, projects, developers, allReviews, allProperties] = await Promise.all([
    listAgents(),
    listProjects(),
    listDevelopers(),
    listReviews(),
    listProperties(),
  ])

  const agent = agents.find((a) => a.id === property.assignedAgentId)
  const project = property.projectId ? projects.find((pr) => pr.id === property.projectId) : undefined
  const developer = property.developerId ? developers.find((d) => d.id === property.developerId) : undefined
  const reviews = allReviews
    .filter((r) => r.targetType === 'property' && r.targetId === property.id && r.status === 'approved')
    .map((r) => ({ ...r, helpfulVoterIds: undefined }))

  const similarProperties = allProperties
    .filter((p) => p.id !== property.id && p.status === 'published' && p.visibility === 'public')
    .slice(0, 3)
    .map((p) => toPublicProperty(p, role))

  const publicProperty = toPublicProperty(property, role)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: publicProperty.title.en,
    description: publicProperty.shortDescription.en,
    datePosted: publicProperty.publishedAt,
    offers: {
      '@type': 'Offer',
      price: publicProperty.price,
      priceCurrency: 'OMR',
      availability: 'https://schema.org/InStock',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: publicProperty.locationName.en,
      addressCountry: 'OM',
    },
    ...(publicProperty.ratingSummary.count > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: publicProperty.ratingSummary.average,
            reviewCount: publicProperty.ratingSummary.count,
          },
        }
      : {}),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PropertyDetailClient
        property={publicProperty}
        agent={agent}
        project={project}
        developer={developer}
        initialReviews={reviews}
        similarProperties={similarProperties}
      />
    </>
  )
}
