import Link from 'next/link'
import React from 'react'
import { Reveal } from '@/components/Reveal'
import { getTranslations } from 'next-intl/server'

export async function LocationCtaBand() {
  const t = await getTranslations('home')
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Reveal>
        <div className="flex flex-col items-start gap-4 rounded-box bg-primary p-8 text-primary-content sm:p-12 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              {t('locationCtaTitle')}
            </h2>
            <p className="max-w-xl text-primary-content/80">
              {t('locationCtaSubtitle')}
            </p>
          </div>
          <Link
            href="/locations"
            className="btn btn-sm border-none bg-primary-content font-semibold text-primary"
          >
            {t('locationCtaButton')} →
          </Link>
        </div>
      </Reveal>
    </section>
  )
}