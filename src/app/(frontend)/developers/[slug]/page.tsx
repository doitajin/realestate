import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { ProjectCard } from '@/components/ProjectCard'
import { buildPageMetadata } from '@/lib/siteSettings'
import { FaBuilding, FaGlobe, FaPhone, FaEnvelope, FaShieldHalved } from 'react-icons/fa6'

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
    <article className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 flex flex-col gap-10">
      {/* Breadcrumb */}
      <nav className="breadcrumbs text-xs text-base-content/70" aria-label="Breadcrumb">
        <ul>
          <li>
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
          </li>
          <li>
            <Link href="/developers" className="hover:text-primary transition-colors">
              Developers
            </Link>
          </li>
          <li className="font-semibold text-base-content">{developer.name}</li>
        </ul>
      </nav>

      {/* Developer Header Banner */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-base-200">
        <div className="flex items-start sm:items-center gap-5">
          {logoUrl ? (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-base-100 border border-base-200 shadow-sm flex items-center justify-center p-3 flex-shrink-0">
              <img src={logoUrl} alt={developer.name} className="w-full h-full object-contain" />
            </div>
          ) : (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-primary/10 text-primary font-display font-bold text-2xl flex items-center justify-center flex-shrink-0">
              {developer.name?.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="badge badge-sm badge-outline text-xs font-semibold text-primary gap-1">
                <FaShieldHalved className="text-[10px]" /> Verified Master Developer
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-display font-bold text-base-content tracking-tight">
              {developer.name}
            </h1>
            <p className="text-sm text-base-content/60">
              {projects.length} Active {projects.length === 1 ? 'Community Project' : 'Community Projects'} in Oman
            </p>
          </div>
        </div>

        {/* Quick Contact Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {developer.phone && (
            <a
              href={`tel:${developer.phone}`}
              className="btn btn-sm sm:btn-md btn-outline rounded-xl text-xs sm:text-sm font-semibold gap-2"
            >
              <FaPhone className="text-primary" />
              <span>{developer.phone}</span>
            </a>
          )}
          {developer.email && (
            <a
              href={`mailto:${developer.email}`}
              className="btn btn-sm sm:btn-md btn-outline rounded-xl text-xs sm:text-sm font-semibold gap-2"
            >
              <FaEnvelope className="text-primary" />
              <span>Email Partner</span>
            </a>
          )}
          {developer.website && (
            <a
              href={developer.website}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm sm:btn-md btn-primary rounded-xl text-xs sm:text-sm font-semibold gap-2"
            >
              <FaGlobe className="text-white" />
              <span>Visit Website ↗</span>
            </a>
          )}
        </div>
      </header>

      {/* About Section */}
      {description && (
        <section className="bg-base-100 border border-base-200 rounded-3xl p-6 sm:p-8 shadow-2xs">
          <h2 className="text-xl font-bold font-display text-base-content mb-3">About {developer.name}</h2>
          <div className="text-base text-base-content/80 leading-relaxed whitespace-pre-line max-w-4xl">
            {description}
          </div>
        </section>
      )}

      {/* Projects Section */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold font-display text-base-content">Projects by {developer.name}</h2>
            <p className="text-sm text-base-content/60 mt-1">Explore available residential communities and real estate portfolios</p>
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center justify-center gap-3 bg-base-100 border border-base-200 rounded-3xl">
            <FaBuilding className="text-3xl text-base-content/30" />
            <h3 className="font-bold text-base text-base-content">No active projects listed</h3>
            <p className="text-xs text-base-content/60">New master developments will appear here upon release.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((p: any) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </section>
    </article>
  )
}
