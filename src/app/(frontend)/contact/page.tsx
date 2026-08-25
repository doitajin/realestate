import { getPayload } from 'payload'
import config from '@/payload.config'
import Link from 'next/link'
import { buildPageMetadata } from '@/lib/siteSettings'
import ContactForm from './ContactForm'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata({
  title: 'Contact Us',
  description: 'Get in touch with our team about properties, viewings and enquiries.',
})

const PhoneIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
  </svg>
)

const MailIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
)

const WhatsAppIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 21l1.65-4.5A8 8 0 1 1 12 20a7.9 7.9 0 0 1-3.9-1l-4.5 1.5Z" />
    <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5.5 0 1-.5 1-1a1 1 0 0 0-1-1h-1a4 4 0 0 1-3-3V9a1 1 0 0 0-1-1 1 1 0 0 0-1 1.5Z" />
  </svg>
)

const LocationIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
)

export default async function ContactPage() {
  const payload = await getPayload({ config: await config })
  const settings = (await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)) as any
  const company = settings?.companyName ?? 'Real Estate'
  const phone = settings?.phone
  const whatsapp = settings?.whatsapp
  const email = settings?.email
  const address = settings?.address
  const socialLinks = Array.isArray(settings?.socialLinks) ? settings.socialLinks : []

  const details = [
    {
      icon: <PhoneIcon />,
      title: 'Phone',
      value: phone,
      href: phone ? `tel:${phone.replace(/\s+/g, '')}` : undefined,
    },
    {
      icon: <MailIcon />,
      title: 'Email',
      value: email,
      href: email ? `mailto:${email}` : undefined,
    },
    {
      icon: <WhatsAppIcon />,
      title: 'WhatsApp',
      value: whatsapp,
      href: whatsapp
        ? `https://api.whatsapp.com/send?phone=${whatsapp.replace(/[^0-9]/g, '')}`
        : undefined,
      external: true,
    },
    {
      icon: <LocationIcon />,
      title: 'Office',
      value: address,
    },
  ].filter((d) => d.value)

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <header className="max-w-2xl space-y-3">
        <span className="badge badge-soft badge-primary">Get in touch</span>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Contact {company}
        </h1>
        <p className="text-base-content/70">
          Questions about a listing or need help with a viewing? Reach out — we usually reply within
          one business day.
        </p>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-1">
          {details.map((d) => (
            <div key={d.title} className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
              <div className="card-body gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {d.icon}
                </span>
                <h3 className="card-title text-base">{d.title}</h3>
                {d.href ? (
                  <a
                    href={d.href}
                    target={d.external ? '_blank' : undefined}
                    rel={d.external ? 'noopener noreferrer' : undefined}
                    className="link link-hover text-base-content/80"
                  >
                    {d.value}
                  </a>
                ) : (
                  <p className="text-base-content/80">{d.value}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-3">
          <ContactForm email={email} />
        </div>
      </div>

      {socialLinks.length > 0 && (
        <section className="mt-12 space-y-4">
          <h2 className="font-display text-xl font-semibold">Follow us</h2>
          <div className="flex flex-wrap gap-2">
            {socialLinks.map((s: any, i: number) => (
              <a
                key={i}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
              >
                {s.platform}
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="divider my-10" />

      <p className="text-base-content/70">
        Prefer to browse first?{' '}
        <Link href="/properties" className="link link-primary">
          View properties
        </Link>{' '}
        or{' '}
        <Link href="/agents" className="link link-primary">
          meet our agents
        </Link>
        .
      </p>
    </div>
  )
}
