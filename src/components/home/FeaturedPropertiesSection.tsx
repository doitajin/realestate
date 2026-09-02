import React from 'react'
import { getTranslations } from 'next-intl/server'
import { SectionHeader } from '@/components/primitives/SectionHeader'
import { Reveal } from '@/components/Reveal'
import { PropertyCard } from '@/components/PropertyCard'
import { EmptyState } from '@/components/EmptyState'
import type { PublicPropertyDTO } from '@/services/property.types'

export async function FeaturedPropertiesSection({
  featured,
  brand,
}: {
  featured: PublicPropertyDTO[]
  brand?: { companyName?: string; logoUrl?: string | null }
}) {
  const t = await getTranslations('home')
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Reveal>
        <SectionHeader
          eyebrow={t('featuredEyebrow')}
          title={t('featuredTitle')}
          description={t('featuredSubtitle')}
          link={{ href: '/properties', label: t('viewAll') }}
        />
      </Reveal>
      {featured.length === 0 ? (
        <EmptyState
          title={t('featuredTitle')}
          description={t('featuredSubtitle')}
          icon={
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="m3 9 18 0" />
              <path d="m9 21 0-12" />
            </svg>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p, i) => (
            <Reveal key={p.id} delay={i * 60}>
              <PropertyCard property={p} brand={brand} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  )
}