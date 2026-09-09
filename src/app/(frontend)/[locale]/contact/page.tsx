import type { Metadata } from 'next'
import Link from 'next/link'
import { buildPageMetadata, getSiteSettings } from '@/lib/siteSettings'
import { PageHeader } from '@/components/primitives/PageHeader'
import { ContactInfo, type ContactDetail } from '@/components/ContactInfo'
import { getTranslations } from 'next-intl/server'
import ContactForm from './ContactForm'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'contact', path: '/contact', locale })
}

export default async function ContactPage() {
  const [settings, t] = await Promise.all([getSiteSettings(), getTranslations('contact')])
  const s: any = settings ?? {}
  const company = s?.companyName ?? 'Real Estate'
  const phone = s?.phone
  const whatsapp = s?.whatsapp
  const email = s?.email
  const address = s?.address
  const socialLinks = Array.isArray(s?.socialLinks) ? s.socialLinks : []

  const allDetails: ContactDetail[] = [
    { icon: 'phone', title: t('phoneLabel'), value: phone, href: phone ? `tel:${phone.replace(/\s+/g, '')}` : undefined },
    { icon: 'mail', title: t('emailLabel'), value: email, href: email ? `mailto:${email}` : undefined },
    {
      icon: 'whatsapp',
      title: 'WhatsApp',
      value: whatsapp,
      href: whatsapp ? `https://api.whatsapp.com/send?phone=${whatsapp.replace(/[^0-9]/g, '')}` : undefined,
      external: true,
    },
    { icon: 'location', title: t('addressLabel'), value: address },
  ]
  const details = allDetails.filter((d) => d.value)

  return (
    <div className="mx-auto my-12 max-w-6xl px-4 sm:py-16">
      <PageHeader
        eyebrow={t('pageTitle')}
        title={t('headquarters')}
        description={t('pageSubtitle')}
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
        <Link href="/properties" className="link link-primary">
          {t('submit', { defaultValue: 'View properties' })}
        </Link>
      </p>
    </div>
  )
}