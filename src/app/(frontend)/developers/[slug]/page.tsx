import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ProjectGrid } from '@/components/primitives/ProjectGrid'
import { EmptyState } from '@/components/EmptyState'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { DeveloperHeader } from '@/components/developer/DeveloperHeader'
import { buildPageMetadata, extractEntitySeo } from '@/lib/siteSettings'
import { locText } from '@/lib/i18n-text'
import { FaBuilding } from 'react-icons/fa6'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'developers',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    locale: 'en',
  })
  const developer = docs[0]
  if (!developer) return buildPageMetadata({ title: 'Developer not found' })
  const seo = extractEntitySeo(developer)
  const fallbackTitle = (developer as any).name ?? 'Developer'
  const title = seo.title || fallbackTitle
  const description = (
    seo.description ||
    locText((developer as any).description)
  )?.slice(0, 160)
  return buildPageMetadata({
    title,
    description: description || undefined,
    image: seo.image,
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
  const logoUrl = developer.logo?.url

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
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Developers', href: '/developers' }, { label: developer.name }]} />

      <DeveloperHeader
        developerName={developer.name}
        developerLogo={logoUrl}
        developerPhone={developer.phone}
        developerEmail={developer.email}
        developerWebsite={developer.website}
        projectCount={projects.length}
      />

      {/* About Section */}
      {description && (
        <section className="rounded-3xl border border-base-200 bg-base-100 p-6 shadow-2xs sm:p-8">
          <h2 className="mb-3 font-display text-xl font-bold text-base-content">About {developer.name}</h2>
          <div className="max-w-4xl whitespace-pre-line text-base leading-relaxed text-base-content/80">
            {description}
          </div>
        </section>
      )}

      {/* Projects Section */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h2>Projects by {developer.name}</h2>
            <p className="mt-1 text-sm text-base-content/60">Explore available residential communities and real estate portfolios</p>
          </div>
        </div>

        <ProjectGrid
          projects={projects}
          empty={
            <EmptyState
              title="No active projects listed"
              description="New master developments will appear here upon release."
              icon={<FaBuilding className="text-3xl text-base-content/30" />}
            />
          }
        />
      </section>
    </article>
  )
}
