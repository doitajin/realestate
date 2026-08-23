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
    <div className="static-page">
      <h1>About {company}</h1>
      <p>
        {company} is a single-company real estate listing portal helping buyers and renters discover
        verified properties across Oman.
      </p>
      <p>
        Our listings are managed by a team of qualified agents who know the local market. Every
        property goes through a review process before it is published, so you can search with
        confidence.
      </p>
      <p>
        Whether you are looking for a new home, an investment, or a rental, our portal is built to
        make property discovery simple.
      </p>
      <p>
        Want to get in touch?{' '}
        <Link href="/contact">Contact us</Link> or browse our{' '}
        <Link href="/properties">latest listings</Link>.
      </p>
    </div>
  )
}