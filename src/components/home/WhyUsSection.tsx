import Link from 'next/link'
import Image from 'next/image'
import React from 'react'
import { Reveal } from '@/components/Reveal'
import { getTranslations } from 'next-intl/server'

export async function WhyUsSection({ totalListings }: { totalListings: number }) {
  const t = await getTranslations('home')
  const items: Array<{ titleKey: string; descKey: string }> = [
    { titleKey: 'whyUsVerifiedTitle', descKey: 'whyUsVerifiedDesc' },
    { titleKey: 'whyUsAgentsTitle', descKey: 'whyUsAgentsDesc' },
    { titleKey: 'whyUsSecureTitle', descKey: 'whyUsSecureDesc' },
    { titleKey: 'whyUsSupportTitle', descKey: 'whyUsSupportDesc' },
  ]
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="grid items-stretch overflow-hidden rounded-box border border-base-200 bg-base-100 shadow-sm ring-1 ring-base-300/60 lg:grid-cols-2">
        <Reveal className="flex flex-col justify-center gap-6 p-8 md:p-12">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="h-px w-6 bg-primary/60" />
            {t('whyUsEyebrow')}
          </span>
          <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-base-content md:text-4xl">
            {t('whyUsTitle')}
          </h2>
          <p className="max-w-prose text-base text-base-content/70">
            {t('whyUsSubtitle')}
          </p>
          <ul className="flex flex-col gap-4">
            {items.map((it) => (
              <li key={it.titleKey} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center bg-success/15 text-success" aria-hidden>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <div>
                  <span className="block font-semibold text-base-content">{t(it.titleKey)}</span>
                  <span className="block text-sm text-base-content/70">{t(it.descKey)}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="block text-4xl font-bold leading-none text-primary">{totalListings.toLocaleString()}+</span>
            <span className="block text-sm text-base-content/60">verified properties active across Oman</span>
          </div>
          <div className="card-actions">
            <Link href="/properties" className="btn btn-sm btn-primary">
              {t('heroCtaPrimary')} →
            </Link>
          </div>
        </Reveal>
        <Reveal delay={120} className="relative min-h-[280px] bg-base-200 lg:min-h-0">
          <Image
            src="/images/interior-living.png"
            alt={t('whyUsSubtitle')}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-base-100/30 via-transparent to-transparent" />
        </Reveal>
      </div>
    </section>
  )
}