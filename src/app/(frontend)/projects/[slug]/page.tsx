import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { PropertyCard } from '@/components/PropertyCard'
import { EmptyState } from '@/components/EmptyState'
import { searchProperties } from '@/services/property.service'
import { buildPageMetadata } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

function locText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const en = (value as Record<string, unknown>).en
    return typeof en === 'string' ? en : ''
  }
  return ''
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug }, status: { equals: 'active' } },
    limit: 1,
    depth: 0,
    locale: 'en',
  })
  const project = docs[0]
  if (!project) return buildPageMetadata({ title: 'Project not found' })
  const name = locText((project as any).name) || 'Project'
  return buildPageMetadata({
    title: name,
    description: locText((project as any).description)?.slice(0, 160) || undefined,
    path: `/projects/${slug}`,
  })
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })

  const { docs } = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug }, status: { equals: 'active' } },
    limit: 1,
    depth: 2,
    locale: 'en',
  })
  const project = docs[0] as any
  if (!project) notFound()

  const name = locText(project.name)
  const description = locText(project.description)
  const locationName = locText(project.location?.name)
  const developerName =
    project.developer && typeof project.developer.name === 'string'
      ? project.developer.name
      : (project.developer?.name as any)?.en ?? ''

  const { docs: properties } = await searchProperties(
    payload,
    { project: project.id, sort: 'newest', limit: 12 },
    'en',
  ).catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 1, page: 1, limit: 12 }))

  const gallery = Array.isArray(project.gallery) ? project.gallery : []

  return (
    <article>
      <nav className="breadcrumb">
        <Link href="/">Home</Link> / <Link href="/projects">Projects</Link> / <span>{name}</span>
      </nav>

      {project.heroImage?.url && <img src={project.heroImage.url} alt={name} className="project-hero" />}

      <div className="project-header">
        <h1>{name}</h1>
        <p className="property-location">{locationName}</p>
      </div>

      <div className="property-detail-grid">
        <div className="property-main">
          {description && (
            <section>
              <h2>Overview</h2>
              <p>{description}</p>
            </section>
          )}

          {gallery.length > 0 && (
            <section>
              <h2>Gallery</h2>
              <div className="gallery-thumbs gallery-row">
                {gallery.map((m: any, i: number) => (
                  <img key={m?.id ?? i} src={m?.url} alt={m?.alt ?? name} loading="lazy" />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="property-sidebar">
          <div className="agent-card">
            <h3>Developer</h3>
            {project.developer?.slug ? (
              <p className="agent-name">
                <Link href={`/developers/${project.developer.slug}`}>{developerName}</Link>
              </p>
            ) : (
              <p className="agent-name">{developerName}</p>
            )}
          </div>
          <div className="agent-card">
            <h3>Details</h3>
            <p>
              Status: <span className="status-pill">{project.status}</span>
            </p>
            {project.completionStatus && <p>Delivery: {project.completionStatus.replace(/_/g, ' ')}</p>}
            {project.location?.slug && (
              <p>
                Location:{' '}
                <Link href={`/locations/${project.location.slug}`}>{locationName}</Link>
              </p>
            )}
          </div>
        </aside>
      </div>

      <section className="section">
        <div className="section-head">
          <h2>Properties in {name}</h2>
          <Link href={`/properties/search?project=${project.id}`}>View all</Link>
        </div>
        {properties.length === 0 ? (
          <EmptyState
            title="No listings yet"
            description="There are no listings available in this project at the moment."
            icon={
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="m3 9 18 0" />
                <path d="m9 21 0-12" />
              </svg>
            }
          />
        ) : (
          <div className="carousel">
            {properties.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}
      </section>
    </article>
  )
}