import { getPayload } from 'payload'
import config from '@/payload.config'
import Link from 'next/link'
import { buildPageMetadata } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata({
  title: 'About Us',
  description: 'Learn more about our real estate portal and the team behind it.',
})

export default async function AboutPage() {
  const payload = await getPayload({ config: await config })
  const settings = await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)
  const company = (settings as any)?.companyName ?? 'Real Estate'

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
          <li className="font-semibold text-base-content">About</li>
        </ul>
      </nav>

      {/* Header Banner */}
      <header className="flex flex-col gap-3 pb-8 border-b border-base-200 max-w-3xl">
        <div className="flex items-center gap-2">
          <span className="badge badge-sm badge-outline text-xs font-semibold text-primary gap-1">
            Our Story
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-base-content tracking-tight">
          About {company}
        </h1>
        <p className="text-base sm:text-lg text-base-content/70 leading-relaxed">
          {company} is a single-company real estate listing portal helping buyers and renters discover
          verified properties across Oman.
        </p>
      </header>

      {/* Content */}
      <div className="flex flex-col gap-8 max-w-3xl">
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold sm:text-2xl text-base-content">
            A team you can trust
          </h2>
          <p className="text-base text-base-content/80 leading-relaxed">
            Our listings are managed by a team of qualified agents who know the local market. Every
            property goes through a review process before it is published, so you can search with
            confidence.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold sm:text-2xl text-base-content">
            Made for every move
          </h2>
          <p className="text-base text-base-content/80 leading-relaxed">
            Whether you are looking for a new home, an investment, or a rental, our portal is built to
            make property discovery simple.
          </p>
        </section>

        <div className="card bg-base-100 border border-base-200 shadow-2xs rounded-2xl p-6 sm:p-8">
          <p className="text-base text-base-content/80 leading-relaxed">
            Want to get in touch?{' '}
            <Link href="/contact" className="link link-primary font-medium">
              Contact us
            </Link>{' '}
            or browse our{' '}
            <Link href="/properties" className="link link-primary font-medium">
              latest listings
            </Link>
            .
          </p>
        </div>
      </div>
    </article>
  )
}