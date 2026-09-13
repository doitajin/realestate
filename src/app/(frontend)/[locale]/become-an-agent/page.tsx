import type { Metadata } from 'next'
import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import Link from 'next/link'
import { FaCheck } from 'react-icons/fa6'
import { getLocalizedPath } from '@/i18n/path'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { BecomeAgentForm } from '@/components/BecomeAgentForm'
import { buildPageMetadata } from '@/lib/siteSettings'
import { getLocale, getTranslations } from 'next-intl/server'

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
  // Access is gated from the header nav: the "Become an Agent" link is only
  // shown to logged-in agents, so agents must be allowed to reach this page
  // (it serves as their agent application / status view). Other roles keep
  // access too.
  const [payload, locale] = await Promise.all([
    getPayload({ config: await config }),
    getLocale(),
  ])
  const { user } = await authenticate(payload, await headers())
  const isAgent = user?.role === 'agent'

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

      {isAgent ? (
        <>
          <PageHeader title={t('alreadyAgentTitle')} description={t('alreadyAgentBody')} />

          <div className="mx-auto w-full max-w-xl">
            <div className="card flex flex-col items-center gap-6 rounded-3xl border border-base-200 bg-base-100 p-8 text-center shadow-xl sm:p-10">
              <div className="flex h-20 w-20 items-center justify-center bg-success/10 text-4xl text-success shadow-xs">
                <FaCheck />
              </div>
              <p className="text-sm leading-relaxed text-base-content/70 sm:text-base">{t('alreadyAgentBody')}</p>
              <Link
                href={getLocalizedPath(locale, '/dashboard/agent')}
                className="btn btn-sm btn-primary mt-2 rounded-xl px-8 font-semibold shadow-md"
              >
                {t('alreadyAgentCta')}
              </Link>
            </div>
          </div>
        </>
      ) : (
        <>
          <PageHeader
            eyebrow={t('introTitle')}
            title={t('pageTitle')}
            description={t('pageSubtitle')}
          />

          <BecomeAgentForm />
        </>
      )}
    </article>
  )
}
