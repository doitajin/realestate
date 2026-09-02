import React from 'react'
import { getTranslations } from 'next-intl/server'
import { SectionHeader } from '@/components/primitives/SectionHeader'
import { Reveal } from '@/components/Reveal'
import { LocationCard } from '@/components/LocationCard'
import { EmptyState } from '@/components/EmptyState'

export async function BrowseLocationsSection({ areas }: { areas: any[] }) {
  const t = await getTranslations('home')
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Reveal>
        <SectionHeader
          eyebrow={t('browseLocationsEyebrow')}
          title={t('browseLocationsTitle')}
          description={t('browseLocationsSubtitle')}
          link={{ href: '/locations', label: t('viewAllLocations') }}
        />
      </Reveal>
      {areas.length === 0 ? (
        <EmptyState
          title={t('browseLocationsTitle')}
          description={t('browseLocationsSubtitle')}
          icon={
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {areas.map((loc, i) => (
            <Reveal key={loc.id} delay={i * 50}>
              <LocationCard location={loc} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  )
}