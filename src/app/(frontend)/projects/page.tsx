import { getPayload } from 'payload'
import config from '@/payload.config'
import { ProjectCard } from '@/components/ProjectCard'
import { buildPageMetadata } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata({
  title: 'Projects',
  description: 'Discover residential and commercial projects across Oman.',
})

export default async function ProjectsPage() {
  const payload = await getPayload({ config: await config })

  const { docs: projects } = await payload
    .find({
      collection: 'projects',
      where: { status: { equals: 'active' } },
      sort: '-featured,-publishedAt',
      limit: 50,
      depth: 1,
      locale: 'en',
    })
    .catch(() => ({ docs: [] as any[] }))

  return (
    <div>
      <h1>Projects</h1>
      <p className="muted">
        Explore new developments and communities across Oman.
      </p>
      {projects.length === 0 ? (
        <p className="empty">No projects published yet.</p>
      ) : (
        <div className="property-grid">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      )}
    </div>
  )
}