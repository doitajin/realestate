import Link from 'next/link'
import React from 'react'
import { Reveal } from '@/components/Reveal'

export function LocationCtaBand() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Reveal>
        <div className="flex flex-col items-start gap-4 rounded-box bg-primary p-8 text-primary-content sm:p-12 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Explore Muscat, Neighbourhood by Neighbourhood
            </h2>
            <p className="max-w-xl text-primary-content/80">
              From the vibrant marina at Al Mouj to the serene hills of Qurum and coastal luxury at Jebel Sifah,
              find the area that fits your lifestyle.
            </p>
          </div>
          <Link
            href="/locations"
            className="btn border-none bg-primary-content font-semibold text-primary"
          >
            Browse Neighbourhood Guides →
          </Link>
        </div>
      </Reveal>
    </section>
  )
}
