import { getPayload } from 'payload'
import config from '@/payload.config'
import Link from 'next/link'
import { buildPageMetadata } from '@/lib/siteSettings'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'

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
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'About' }]} />

      <PageHeader
        eyebrow="Our Story"
        title={`About ${company}`}
        description={`${company} is a single-company real estate listing portal helping buyers and renters discover verified properties across Oman.`}
      />

      <div className="flex max-w-3xl flex-col gap-8">
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold text-base-content sm:text-2xl">
            A team you can trust
          </h2>
          <p className="text-base leading-relaxed text-base-content/80">
            Our listings are managed by a team of qualified agents who know the local market. Every property
            goes through a review process before it is published, so you can search with confidence.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold text-base-content sm:text-2xl">Made for every move</h2>
          <p className="text-base leading-relaxed text-base-content/80">
            Whether you are looking for a new home, an investment, or a rental, our portal is built to make
            property discovery simple.
          </p>
        </section>

        <div className="card rounded-2xl border border-base-200 bg-base-100 p-6 shadow-2xs sm:p-8">
          <p className="text-base leading-relaxed text-base-content/80">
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
