import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { ProjectCard } from '@/components/ProjectCard'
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
    collection: 'developers',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    locale: 'en',
  })
  const developer = docs[0]
  if (!developer) return buildPageMetadata({ title: 'Developer not found' })
  const name = (developer as any).name ?? 'Developer'
  return buildPageMetadata({
    title: name,
    description: locText((developer as any).description)?.slice(0, 160) || undefined,
    path: `/developers/${slug}`,
  })
}

export default async function DeveloperPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })

  const { docs } = await payload.find({
    collection: 'developers',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    locale: 'en',
  })
  const developer = docs[0] as any
  if (!developer) notFound()

  const description = locText(developer.description)

  const { docs: projects } = await payload
    .find({
      collection: 'projects',
      where: { developer: { equals: developer.id }, status: { equals: 'active' } },
      limit: 50,
      depth: 1,
      locale: 'en',
    })
    .catch(() => ({ docs: [] as any[] }))

  return (
    <article>
      <nav className="breadcrumb">
        <Link href="/">Home</Link> / <Link href="/developers">Developers</Link> /{' '}
        <span>{developer.name}</span>
      </nav>

      <div className="project-header">
        <h1>{developer.name}</h1>
        {developer.website && (
          <p>
            <a href={developer.website} target="_blank" rel="noopener noreferrer">
              {developer.website.replace(/^https?:\/\//, '')}
            </a>
          </p>
        )}
      </div>

      {description && (
        <section className="section">
          <h2>About</h2>
          <p>{description}</p>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>Projects by {developer.name}</h2>
        </div>
        {projects.length === 0 ? (
          <p className="empty">No projects listed yet.</p>
        ) : (
          <div className="property-grid">
            {projects.map((p: any) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </section>
    </article>
  )
}