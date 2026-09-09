import type { Metadata } from 'next'
import { buildPageMetadata, getSiteSettings } from '@/lib/siteSettings'
import { ContentPage, type ContentSection } from '@/components/ContentPage'
import { getTranslations, getLocale } from 'next-intl/server'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'privacy', path: '/privacy', locale })
}

const UNSET = '—'

/**
 * Privacy notice.
 *
 * Structured to satisfy the Oman Personal Data Protection Law disclosure list:
 * controller identity, DPO contact, purposes and legal basis, categories of
 * data, retention, cross-border transfers, data-subject rights and how to
 * exercise them, the right to complain to MTCIT, automated decision-making and
 * children's data.
 *
 * Controller / DPO values come from Site Settings → "Legal & Data Protection"
 * so they can be maintained without a code change.
 */
export default async function PrivacyPage() {
  const [t, locale, settings] = await Promise.all([
    getTranslations('privacy'),
    getLocale(),
    getSiteSettings().catch(() => null),
  ])

  const legal = (settings as any)?.legal ?? {}
  const companyName: string = (settings as any)?.companyName || 'Real Estate'
  const dpoEmail: string = legal.dpoEmail || ''
  const dpoPhone: string = legal.dpoPhone || ''
  const version: string = legal.privacyPolicyVersion || '1.0'
  const updatedAt: string = legal.privacyPolicyUpdatedAt
    ? new Date(legal.privacyPolicyUpdatedAt).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10)

  const controllerSection: ContentSection = {
    title: t('controllerTitle'),
    body: legal.companyCrNumber
      ? t('controllerBody', {
          companyName,
          crNumber: legal.companyCrNumber,
          address: legal.registeredAddress || UNSET,
        })
      : t('controllerBodyShort', { companyName }),
  }

  const dpoSection: ContentSection = {
    title: t('dpoTitle'),
    body: dpoEmail
      ? dpoPhone
        ? t('dpoBody', { email: dpoEmail, phone: dpoPhone })
        : t('dpoBodyEmailOnly', { email: dpoEmail })
      : t('notAppointed'),
  }

  const sections: ContentSection[] = [
    { title: t('introTitle'), body: t('introBody') },
    controllerSection,
    dpoSection,
    { title: t('dataTitle'), body: t('dataBody') },
    { title: t('usageTitle'), body: t('usageBody') },
    { title: t('legalBasisTitle'), body: t('legalBasisBody') },
    { title: t('sharingTitle'), body: t('sharingBody') },
    { title: t('transfersTitle'), body: t('transfersBody') },
    { title: t('retentionTitle'), body: t('retentionBody') },
    { title: t('cookiesTitle'), body: t('cookiesBody') },
    { title: t('rightsTitle'), body: t('rightsBody') },
    { title: t('exerciseTitle'), body: t('exerciseBody') },
    { title: t('complaintTitle'), body: t('complaintBody') },
    { title: t('automatedTitle'), body: t('automatedBody') },
    { title: t('childrenTitle'), body: t('childrenBody') },
    { title: t('securityTitle'), body: t('securityBody') },
    { title: t('contactTitle'), body: t('contactBody') },
    { title: t('updatesTitle'), body: t('updatesBody') },
  ]

  void locale // kept for future locale-specific formatting

  return (
    <ContentPage
      title={t('pageTitle')}
      badge={t('policyVersion', { version, date: updatedAt })}
      sections={sections}
    />
  )
}
