import Link from 'next/link'
import Image from 'next/image'
import React from 'react'
import { getTranslations } from 'next-intl/server'
import { SearchBar, type SearchBarLocation, type SearchBarOption } from '@/components/SearchBar'
import { ShieldCheck, Award, CheckCircle2, Building, Sparkles } from 'lucide-react'

export async function HeroSection({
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
  const t = await getTranslations('home')

  const popularLocations = [
    'Muscat',
    'Al Mouj',
    'Qurum',
    'Shatti Al Qurum',
    'Muscat Hills',
    'Jebel Sifah',
  ]

  return (
    <section className="relative overflow-hidden bg-base-100 py-10 sm:py-14 md:py-18 lg:py-22">
      {/* Subtle architectural atmosphere and radiant light */}
      <div
        className="pointer-events-none absolute -top-48 start-1/2 -translate-x-1/2 h-[420px] w-full max-w-7xl rounded-full bg-primary/10 blur-[130px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/2 end-0 h-[300px] w-[300px] rounded-full bg-secondary/10 blur-[100px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Main 2-Column Responsive Hero Grid */}
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Eyebrow, Display Headline, Value Pitch & Trust Signals */}
          <div className="flex flex-col items-start gap-5 sm:gap-6 lg:col-span-7">
            {/* Editorial Eyebrow */}
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{t('heroEyebrow')}</span>
            </div>

            {/* Display Headline with text-balance to eradicate orphan words */}
            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-base-content leading-[1.1] text-balance">
              {t('heroTitle')}
            </h1>

            {/* Value Proposition Description */}
            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-base-content/75">
              {t('heroSubtitle')}
            </p>

            {/* Key Trust Signals & Verification Markers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full pt-1">
              <div className="flex items-center gap-2.5 rounded-xl bg-base-200/50 border border-base-200 p-2.5 sm:p-3">
                <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-base-content leading-tight">
                    100% Title-Deed Audited
                  </span>
                  <span className="text-[11px] text-base-content/60 leading-tight">
                    Integrated Tourism Complex (ITC) &amp; Freehold
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-base-200/50 border border-base-200 p-2.5 sm:p-3">
                <Award className="h-5 w-5 text-secondary shrink-0" />
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-base-content leading-tight">
                    RERA &amp; Ministry Licensed
                  </span>
                  <span className="text-[11px] text-base-content/60 leading-tight">
                    Zero duplicate listings · Direct broker inventory
                  </span>
                </div>
              </div>
            </div>

            {/* Popular Quick Searches */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="font-semibold text-base-content/50 uppercase tracking-wider text-[11px]">
                Popular:
              </span>
              {popularLocations.map((loc) => (
                <Link
                  key={loc}
                  href={`/properties/search?location=${encodeURIComponent(loc)}`}
                  className="rounded-lg border border-base-300/70 bg-base-100 px-3 py-1.5 font-medium text-base-content/80 transition-all hover:border-primary hover:bg-primary hover:text-primary-content active:scale-95 shadow-2xs"
                >
                  {loc}
                </Link>
              ))}
            </div>
          </div>

          {/* Right Column: Hero Visual Showcase Card with Overlay Details */}
          <div className="relative w-full lg:col-span-5">
            <div className="group relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-[4/3] w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-base-300/80 bg-base-200 shadow-2xl transition-all duration-500 hover:shadow-primary/10">
              <Image
                src="/images/hero-villa.png"
                alt="Luxury Waterfront Villa in Al Mouj Muscat, Sultanate of Oman"
                fill
                priority
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 40vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              {/* Measured contrast scrim */}
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                aria-hidden="true"
              />

              {/* Top pill badge */}
              <div className="absolute top-4 start-4 sm:top-5 sm:start-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/20 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Verified Residence
                </span>
              </div>

              {/* Bottom Information Card */}
              <div className="absolute bottom-4 start-4 end-4 sm:bottom-5 sm:start-5 sm:end-5 rounded-xl sm:rounded-2xl bg-black/45 backdrop-blur-md border border-white/15 p-3.5 sm:p-4 text-white shadow-lg">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
                      Al Mouj · Muscat
                    </span>
                    <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                      Luxury Waterfront Villa
                    </h2>
                  </div>
                  <div className="text-end shrink-0">
                    <span className="block text-[10px] text-white/70 uppercase">Freehold ITC</span>
                    <span className="font-mono text-sm sm:text-base font-bold text-emerald-400">
                      185,000 {currencyCode ?? 'OMR'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar Container spanning the hero width */}
        <div className="mt-10 sm:mt-12 lg:mt-14">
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