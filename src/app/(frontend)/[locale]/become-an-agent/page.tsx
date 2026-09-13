import type { Metadata } from 'next'
import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { BecomeAgentForm } from '@/components/BecomeAgentForm'
import { buildPageMetadata } from '@/lib/siteSettings'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'become-agent', path: '/become-an-agent', locale })
}

export default async function BecomeAnAgentPage() {
  // Already an agent — no reason to apply again, so send them to their dashboard.
  // Other roles (customer / admin) keep access.
  const [payload, locale] = await Promise.all([
    getPayload({ config: await config }),
    getLocale(),
  ])
  const { user } = await authenticate(payload, await headers())
  if (user?.role === 'agent') {
    redirect(getLocalizedPath(locale, '/dashboard/agent'))
  }

  const [t, tNav] = await Promise.all([
    getTranslations('becomeAgent'),
    getTranslations('nav'),
  ])

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6 md:py-12">
      <Breadcrumbs
        items={[
          { label: tNav('home'), href: '/' },
          { label: tNav('agents'), href: '/agents' },
          { label: tNav('becomeAgent') },
        ]}
      />

      <PageHeader
        eyebrow={t('introTitle')}
        title={t('pageTitle')}
        description={t('pageSubtitle')}
      />

      <BecomeAgentForm />
    </article>
  )
}
