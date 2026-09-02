import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { BecomeAgentForm } from '@/components/BecomeAgentForm'
import { buildPageMetadata } from '@/lib/siteSettings'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Become an Agent',
    description: 'Expand your portfolio, connect with qualified buyers and investors, and showcase luxury listings across Oman.',
  })
}

export default async function BecomeAnAgentPage() {
  const [t, tNav] = await Promise.all([getTranslations('becomeAgent'), getTranslations('nav')])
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