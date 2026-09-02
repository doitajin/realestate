import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/siteSettings'
import { ContentPage } from '@/components/ContentPage'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Privacy Policy',
  })
}

export default async function PrivacyPage() {
  const t = await getTranslations('privacy')
  const sections = [
    { title: t('dataTitle'), body: t('dataBody') },
    { title: t('usageTitle'), body: t('usageBody') },
    { title: t('cookiesTitle'), body: t('cookiesBody') },
    { title: t('rightsTitle'), body: t('rightsBody') },
    { title: t('contactTitle'), body: t('contactBody') },
  ]
  return <ContentPage title={t('pageTitle')} badge={t('updatesTitle')} sections={sections} />
}