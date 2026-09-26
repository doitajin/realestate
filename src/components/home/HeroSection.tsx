import Link from 'next/link'
import Image from 'next/image'
import React from 'react'
import { getTranslations } from 'next-intl/server'
import { SearchBar, type SearchBarLocation, type SearchBarOption } from '@/components/SearchBar'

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
  return (
    <section className="relative overflow-hidden bg-base-100">
      <Image
        src="/images/hero-villa.png"
        alt={t('heroSubtitle')}
        fill
        priority
        fetchPriority="high"
        loading="eager"
        sizes="(max-width: 1023px) 0px, 50vw"
        className="hidden object-cover lg:block !left-auto !right-0 !w-1/2"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-base-100 via-base-100/95 to-base-100/40 lg:to-transparent" />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:min-h-[56vh] lg:grid-cols-12">
          <div className="flex max-w-2xl flex-col items-start gap-6 lg:col-span-7">
            <span className="badge badge-soft badge-primary gap-2 px-3 py-1.5 text-xs">
              <span className="size-2 bg-primary" />
              {t('heroEyebrow')}
            </span>

            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-base-content sm:text-6xl lg:text-7xl">
              {t('heroTitle')}
            </h1>

            <p className="max-w-xl text-lg leading-relaxed text-base-content/70">
              {t('heroSubtitle')}
            </p>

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
                2,400+ families &amp; investors across Oman
              </p>
            </div>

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