import type { Metadata } from 'next'
import Link from 'next/link'
import { buildPageMetadata, getSiteSettings } from '@/lib/siteSettings'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { getTranslations } from 'next-intl/server'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'about', path: '/about', locale })
}

export default async function AboutPage() {
  const [settings, t, tNav] = await Promise.all([getSiteSettings(), getTranslations('about'), getTranslations('nav')])
  const company = settings?.companyName ?? 'Real Estate'

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: tNav('home'), href: '/' }, { label: tNav('about') }]} />

      <PageHeader
        eyebrow={t('pageTitle')}
        title={t('introTitle')}
        description={`${company} — ${t('introBody')}`}
      />

      <div className="flex max-w-3xl flex-col gap-8">
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold text-base-content sm:text-2xl">
            {t('missionTitle')}
          </h2>
          <p className="text-base leading-relaxed text-base-content/80">
            {t('missionBody')}
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold text-base-content sm:text-2xl">{t('valuesTitle')}</h2>
          <p className="text-base leading-relaxed text-base-content/80">
            {t('valuesTransparency')}, {t('valuesTrust')}, {t('valuesLocal')}, {t('valuesService')}.
          </p>
        </section>

        <div className="card rounded-2xl border border-base-200 bg-base-100 p-6 shadow-2xs sm:p-8">
          <p className="text-base leading-relaxed text-base-content/80">
            <Link href="/contact" className="link link-primary font-medium">
              {tNav('contact')}
            </Link>{' '}
            /{' '}
            <Link href="/properties" className="link link-primary font-medium">
              {tNav('properties')}
            </Link>
          </p>
        </div>
      </div>
    </article>
  )
}