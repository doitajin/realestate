import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import type { Metadata } from 'next'
import { ProjectGrid } from '@/components/primitives/ProjectGrid'
import { EmptyState } from '@/components/EmptyState'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { DeveloperHeader } from '@/components/developer/DeveloperHeader'
import { buildPageMetadata, extractEntitySeo } from '@/lib/siteSettings'
import { locText } from '@/lib/i18n-text'
import { FaBuilding } from 'react-icons/fa6'
import { getLocale } from 'next-intl/server'
import { cachedDeveloperBySlug, cachedDeveloperProjects } from '@/lib/cachedQueries'
import { resolveSlugWithFallback, decodeSlug } from '@/lib/slugResolution'

export const dynamic = 'force-dynamic'

/**
 * One resolver, shared by `generateMetadata` and the page body. `generateMetadata`
 * resolves with `redirect: false` so it can still emit a correct title and a
 * canonical link; the page body performs the redirect — see
 * `lib/slugResolution.ts` for why the response cannot carry a real 308.
 */
const resolveDeveloper = async (slug: string, locale: string, redirect = true) => {
  const payload = await getPayload({ config: await config })
  return resolveSlugWithFallback<Record<string, any>>({
    payload,
    collection: 'developers',
    slug,
    locale,
    fallbackLocale: 'en',
    fetchDetail: (s, l) => cachedDeveloperBySlug(s, l),
    href: (s, l) => `/${l}/developers/${encodeURIComponent(s)}`,
    redirect,
  })
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const { doc: developer, canonicalSlug } = await resolveDeveloper(decodeSlug(slug), locale, false)
  if (!developer) return buildPageMetadata({ title: 'Developer not found' })
  const seo = extractEntitySeo(developer)
  const fallbackTitle = locText((developer as any).name, locale) || 'Developer'
  const title = seo.title || fallbackTitle
  const description = (
    seo.description ||
    locText((developer as any).description, locale)
  )?.slice(0, 160)
  return buildPageMetadata({
    title,
    description: description || undefined,
    image: seo.image,
    path: `/developers/${canonicalSlug ?? decodeSlug(slug)}`,
    locale,
  })
}

export default async function DeveloperPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const locale = await getLocale()
  const decodedSlug = decodeSlug(slug)

  const { doc: developer } = await resolveDeveloper(decodedSlug, locale)
  if (!developer) notFound()

  const description = locText(developer.description, locale)
  const logoUrl = developer.logo?.url

  const projects = await cachedDeveloperProjects(developer.id, locale)

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Developers', href: '/developers' }, { label: locText(developer.name, locale) }]} />

      <DeveloperHeader
        developerName={locText(developer.name, locale)}
        developerLogo={logoUrl}
        developerPhone={developer.phone}
        developerEmail={developer.email}
        developerWebsite={developer.website}
        projectCount={projects.length}
      />

      {/* About Section */}
      {description && (
        <section className="rounded-xl border border-base-200 bg-base-100 p-6 shadow-2xs sm:p-8">
          <h2 className="mb-3 font-display text-xl font-bold text-base-content">About {locText(developer.name, locale)}</h2>
          <div className="max-w-4xl whitespace-pre-line text-base leading-relaxed text-base-content/80">
            {description}
          </div>
        </section>
      )}

      {/* Projects Section */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h2>Projects by {locText(developer.name, locale)}</h2>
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
