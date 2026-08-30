import { getPayload } from 'payload'
import config from '@/payload.config'
import Link from 'next/link'
import { buildPageMetadata } from '@/lib/siteSettings'
import { PageHeader } from '@/components/primitives/PageHeader'
import { ContactInfo, type ContactDetail } from '@/components/ContactInfo'
import ContactForm from './ContactForm'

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

  const allDetails: ContactDetail[] = [
    { icon: 'phone', title: 'Phone', value: phone, href: phone ? `tel:${phone.replace(/\s+/g, '')}` : undefined },
    { icon: 'mail', title: 'Email', value: email, href: email ? `mailto:${email}` : undefined },
    {
      icon: 'whatsapp',
      title: 'WhatsApp',
      value: whatsapp,
      href: whatsapp ? `https://api.whatsapp.com/send?phone=${whatsapp.replace(/[^0-9]/g, '')}` : undefined,
      external: true,
    },
    { icon: 'location', title: 'Office', value: address },
  ]
  const details = allDetails.filter((d) => d.value)

  return (
    <div className="mx-auto my-12 max-w-6xl px-4 sm:py-16">
      <PageHeader
        eyebrow="Get in touch"
        title={`Contact ${company}`}
        description="Questions about a listing or need help with a viewing? Reach out — we usually reply within one business day."
      />

      <div className="mt-10 grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <ContactInfo details={details} socialLinks={socialLinks} />
        </div>

        <div className="lg:col-span-3">
          <ContactForm email={email} />
        </div>
      </div>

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
