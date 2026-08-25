import { getPayload } from 'payload'
import config from '@/payload.config'
import { ProjectCard } from '@/components/ProjectCard'
import { EmptyState } from '@/components/EmptyState'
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
    <div className="bg-base-100">
      <section className="border-b border-base-200">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="h-px w-6 bg-primary/60" />
            Developments in Oman
          </span>
          <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Projects &amp; Master Communities
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-base-content/70">
            Explore new developments and communities across Oman.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {projects.length === 0 ? (
          <EmptyState
            title="No projects published yet"
            description="Check back soon for the latest developments across Oman."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}