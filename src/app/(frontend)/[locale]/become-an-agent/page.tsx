import type { Metadata } from 'next'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { BecomeAgentForm } from '@/components/BecomeAgentForm'
import { buildPageMetadata } from '@/lib/siteSettings'
import { pickLocalized } from '@/i18n/localized'
import { getLocale, getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Become an Agent',
    description: 'Expand your portfolio, connect with qualified buyers and investors, and showcase luxury listings across Oman.',
  })
}

export default async function BecomeAnAgentPage() {
  const locale = await getLocale()
  const [t, tNav, payload] = await Promise.all([
    getTranslations('becomeAgent'),
    getTranslations('nav'),
    getPayload({ config: await config }),
  ])

  // Coverage areas come from the same locations taxonomy used by property
  // search, so an agent's areas match the filters buyers actually use.
  const areasRes = await payload
    .find({
      collection: 'locations',
      where: {
        isActive: { equals: true },
        type: { in: ['governorate', 'city', 'area', 'neighborhood'] },
      },
      limit: 100,
      depth: 0,
      sort: 'sortOrder',
      locale: locale as any,
      select: { id: true, name: true, type: true },
    })
    .catch(() => ({ docs: [] as any[] }))

  const areas = areasRes.docs
    .map((loc: any) => ({ id: String(loc.id), name: pickLocalized(loc.name, locale) }))
    .filter((loc: { id: string; name: string }) => !!loc.name)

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

      <BecomeAgentForm areas={areas} />
    </article>
  )
}
