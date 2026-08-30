import React from 'react'
import { SectionHeader } from '@/components/primitives/SectionHeader'
import { Reveal } from '@/components/Reveal'
import { LocationCard } from '@/components/LocationCard'
import { EmptyState } from '@/components/EmptyState'

export function BrowseLocationsSection({ areas }: { areas: any[] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Reveal>
        <SectionHeader title="Explore Prime Locations" link={{ href: '/locations', label: 'View all locations →' }} />
      </Reveal>
      {areas.length === 0 ? (
        <EmptyState
          title="No locations found"
          description="No prime locations available at the moment."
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
