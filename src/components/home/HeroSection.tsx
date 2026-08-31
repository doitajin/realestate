import Link from 'next/link'
import Image from 'next/image'
import React from 'react'
import { SearchBar, type SearchBarLocation, type SearchBarOption } from '@/components/SearchBar'

export function HeroSection({
  searchLocations,
  purposeOptions,
  bedroomOptions,
  currencyCode,
}: {
  searchLocations: SearchBarLocation[]
  purposeOptions?: SearchBarOption[]
  bedroomOptions?: SearchBarOption[]
  currencyCode?: string
}) {
  return (
    <section className="relative overflow-hidden bg-base-100">
      {/* Full-bleed property image, revealed from the right on lg+ */}
      <Image
        src="/images/hero-villa.png"
        alt="Modern Omani villa with a private pool overlooking the sea"
        fill
        priority
        loading="eager"
        sizes="50vw"
        className="hidden object-cover lg:block !left-auto !right-0 !w-1/2"
      />
      {/* Light wash keeps the left content readable and lets the image breathe on the right */}
      <div className="absolute inset-0 bg-gradient-to-r from-base-100 via-base-100/95 to-base-100/40 lg:to-transparent" />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:min-h-[56vh] lg:grid-cols-12">
          <div className="flex max-w-2xl flex-col items-start gap-6 lg:col-span-7">
            <span className="badge badge-soft badge-primary gap-2 px-3 py-1.5 text-xs">
              <span className="size-2 bg-primary" />
              Verified Omani Luxury &amp; Residential Portfolios
            </span>

            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-base-content sm:text-6xl lg:text-7xl">
              Find Your <span className="text-primary">Sanctuary</span> in the Sultanate
            </h1>

            <p className="max-w-xl text-lg leading-relaxed text-base-content/70">
              Discover hand-picked villas, beachfront estates, and prime developments across Muscat and Oman
              with absolute transparency.
            </p>

            {/* Trust + social proof */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="avatar-group -space-x-4">
                <div className="avatar placeholder">
                  <div className="w-10 bg-primary text-primary-content">
                    <span className="text-xs font-bold">LM</span>
                  </div>
                </div>
                <div className="avatar placeholder">
                  <div className="w-10 bg-secondary text-secondary-content">
                    <span className="text-xs font-bold">SH</span>
                  </div>
                </div>
                <div className="avatar placeholder">
                  <div className="w-10 bg-accent text-accent-content">
                    <span className="text-xs font-bold">FA</span>
                  </div>
                </div>
                <div className="avatar placeholder">
                  <div className="w-10 bg-neutral text-neutral-content">
                    <span className="text-xs font-bold">+2k</span>
                  </div>
                </div>
              </div>
              <p className="text-sm text-base-content/70">
                Trusted by <span className="font-semibold text-base-content">2,400+</span> families &amp;
                investors across Oman
              </p>
            </div>

            {/* Popular searches */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-base-content/60">Popular:</span>
              {['Muscat', 'Al Mouj', 'Qurum', 'Jebel Sifah'].map((loc) => (
                <Link
                  key={loc}
                  href={`/properties/search?location=${encodeURIComponent(loc)}`}
                  className="badge badge-outline border-base-300 px-3 py-2 font-medium badge-primary transition-colors hover:bg-primary hover:text-primary-content"
                >
                  {loc}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Full-width, responsive search dock */}
        <div className="mt-10 lg:mt-14">
          <SearchBar
            locations={searchLocations}
            purposeOptions={purposeOptions}
            bedroomOptions={bedroomOptions}
            currencyCode={currencyCode}
          />
        </div>
      </div>
    </section>
  )
}
