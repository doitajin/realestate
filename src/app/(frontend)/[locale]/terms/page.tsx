import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/siteSettings'
import { ContentPage } from '@/components/ContentPage'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'terms', path: '/terms', locale })
}

export default async function TermsPage() {
  const t = await getTranslations('terms')
  const sections = [
    { title: t('introTitle'), body: t('introBody') },
    { title: t('useTitle'), body: t('useBody') },
    { title: t('listingsTitle'), body: t('listingsBody') },
    { title: t('liabilityTitle'), body: t('liabilityBody') },
    { title: t('lawTitle'), body: t('lawBody') },
  ]
  return <ContentPage title={t('pageTitle')} badge={t('changesTitle')} sections={sections} />
}