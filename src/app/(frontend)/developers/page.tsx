import { getPayload } from 'payload'
import config from '@/payload.config'
import { DeveloperCard } from '@/components/DeveloperCard'
import { buildPageMetadata } from '@/lib/siteSettings'
import Link from 'next/link'
import { FaBuilding, FaShieldHalved } from 'react-icons/fa6'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata({
  title: 'Real Estate Developers',
  description: 'Explore verified master developers and architectural visionaries building Oman’s premier residential communities.',
})

export default async function DevelopersPage() {
  const payload = await getPayload({ config: await config })

  const { docs: developers } = await payload
    .find({ collection: 'developers', limit: 100, depth: 1, locale: 'en' })
    .catch(() => ({ docs: [] as any[] }))

  // Count active projects per developer.
  const { docs: projects } = await payload
    .find({ collection: 'projects', where: { status: { equals: 'active' } }, limit: 500, depth: 0 })
    .catch(() => ({ docs: [] as any[] }))
  const counts = new Map<string, number>()
  for (const proj of projects) {
    if (!proj.developer) continue
    const key = String((proj.developer as any).id ?? proj.developer)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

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
          <li className="font-semibold text-base-content">Developers</li>
        </ul>
      </nav>

      {/* Header Banner */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-base-200">
        <div className="flex flex-col gap-3 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="badge badge-sm badge-outline text-xs font-semibold text-primary gap-1">
              <FaShieldHalved className="text-[10px]" /> Verified Partners
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-base-content tracking-tight">
            Developers
          </h1>
          <p className="text-base sm:text-lg text-base-content/70 leading-relaxed">
            Discover the visionary development houses shaping the future of architecture, master-planned communities, and luxury living across Oman.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="stats bg-base-100 border border-base-200 shadow-2xs rounded-2xl">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">Verified Partners</div>
              <div className="stat-value text-2xl font-display font-bold text-primary">{developers.length}</div>
            </div>
          </div>
        </div>
      </header>

      {/* Developers Grid */}
      {developers.length === 0 ? (
        <div className="py-20 text-center flex flex-col items-center justify-center gap-4 bg-base-100 border border-base-200 rounded-3xl">
          <FaBuilding className="text-4xl text-base-content/30" />
          <h3 className="text-lg font-bold text-base-content">No developers listed yet</h3>
          <p className="text-sm text-base-content/60">Please check back soon as we onboard new partners.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {developers.map((d: any) => (
            <DeveloperCard key={d.id} developer={{ ...d, projectCount: counts.get(String(d.id)) ?? 0 }} />
          ))}
        </div>
      )}
    </article>
  )
}
