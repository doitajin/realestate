import { getPayload } from 'payload'
import config from '@/payload.config'
import Link from 'next/link'
import { buildPageMetadata } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata({
  title: 'Contact Us',
  description: 'Get in touch with our team about properties, viewings and enquiries.',
})

export default async function ContactPage() {
  const payload = await getPayload({ config: await config })
  const settings = (await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)) as any
  const company = settings?.companyName ?? 'Real Estate'
  const phone = settings?.phone
  const whatsapp = settings?.whatsapp
  const email = settings?.email
  const address = settings?.address
  const socialLinks = Array.isArray(settings?.socialLinks) ? settings.socialLinks : []

  return (
    <div className="static-page">
      <h1>Contact {company}</h1>
      <p className="muted">
        Questions about a listing or need help with a viewing? Reach out — we usually reply within one
        business day.
      </p>

      <div className="contact-grid">
        {phone && (
          <div className="agent-card">
            <h3>Phone</h3>
            <p>
              <a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a>
            </p>
          </div>
        )}
        {email && (
          <div className="agent-card">
            <h3>Email</h3>
            <p>
              <a href={`mailto:${email}`}>{email}</a>
            </p>
          </div>
        )}
        {whatsapp && (
          <div className="agent-card">
            <h3>WhatsApp</h3>
            <p>
              <a
                href={`https://api.whatsapp.com/send?phone=${whatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {whatsapp}
              </a>
            </p>
          </div>
        )}
        {address && (
          <div className="agent-card">
            <h3>Office</h3>
            <p>{address}</p>
          </div>
        )}
      </div>

      {socialLinks.length > 0 && (
        <section className="section">
          <h2>Follow us</h2>
          <div className="chips">
            {socialLinks.map((s: any, i: number) => (
              <a key={i} className="chip" href={s.url} target="_blank" rel="noopener noreferrer">
                {s.platform}
              </a>
            ))}
          </div>
        </section>
      )}

      <p className="muted">
        Prefer to browse first?{' '}
        <Link href="/properties">View properties</Link> or{' '}
        <Link href="/agents">meet our agents</Link>.
      </p>
    </div>
  )
}