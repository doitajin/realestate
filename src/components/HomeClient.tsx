'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Building2, Compass, MapPin, Search, ShieldCheck, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { HERO_IMAGE } from '@/lib/data'
import { formatCompactOMR, mediaUrl, pick } from '@/lib/format'
import type { LocationItem, Project, Property } from '@/lib/types'
import { usePortal } from './PortalProvider'
import { PropertyCard } from './PropertyCard'

interface HomeClientProps {
  properties: Property[]
  projects: Project[]
  locations: LocationItem[]
}

export function HomeClient({ properties, projects, locations }: HomeClientProps) {
  const router = useRouter()
  const { locale, t } = usePortal()

  const [purpose, setPurpose] = useState<'sale' | 'rent'>('sale')
  const [locationSlug, setLocationSlug] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [bedrooms, setBedrooms] = useState('')

  const published = properties.filter((p) => p.status === 'published' && p.visibility === 'public')
  const featuredProperties = published.filter((p) => p.featured).slice(0, 3)
  const latestProperties = published.slice(0, 6)
  const featuredLocations = locations.filter((l) => l.featured).slice(0, 6)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    params.set('purpose', purpose)
    if (locationSlug !== 'all') params.set('location', locationSlug)
    if (minPrice) params.set('minPrice', minPrice)
    if (maxPrice) params.set('maxPrice', maxPrice)
    if (bedrooms) params.set('bedrooms', bedrooms)
    router.push(`/properties?${params.toString()}`)
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[var(--op-border)] bg-[var(--op-surface)]">
        <div className="pointer-events-none absolute inset-y-0 end-0 w-full lg:w-[58%]">
          <Image
            src={mediaUrl(HERO_IMAGE)}
            alt="Beachfront villa in Oman"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 58vw"
            referrerPolicy="no-referrer"
            className="object-cover opacity-25 lg:opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--op-surface)] via-[var(--op-surface)]/85 to-transparent rtl:bg-gradient-to-l" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--op-surface)] to-transparent" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 lg:px-8 lg:pb-20 lg:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-2xl"
          >
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#146356]/20 bg-[#146356]/10 px-3 py-1.5 text-xs font-semibold text-[var(--op-primary)]">
              <span className="h-2 w-2 rounded-sm bg-[var(--op-primary)]" />
              {t.hero.badge}
            </div>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[var(--op-text)] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              {t.hero.title}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--op-muted)] sm:text-lg">
              {t.hero.subtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {['LM', 'SH', 'FA', '+2k'].map((tag, idx) => (
                  <span
                    key={tag}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--op-surface)] text-[11px] font-bold text-white ${
                      idx === 3 ? 'bg-slate-900' : 'bg-[#146356]'
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <span className="text-sm font-medium text-[var(--op-muted)]">{t.hero.socialProof}</span>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[var(--op-muted)]">{t.hero.popular}</span>
              {[
                { slug: 'muscat', label: locale === 'ar' ? 'مسقط' : 'Muscat' },
                { slug: 'al-mouj', label: locale === 'ar' ? 'الموج' : 'Al Mouj' },
                { slug: 'qurum-heights', label: locale === 'ar' ? 'القرم' : 'Qurum' },
                { slug: 'jebel-sifah', label: locale === 'ar' ? 'جبل سيفة' : 'Jebel Sifah' },
              ].map((loc) => (
                <Link
                  key={loc.slug}
                  href={`/locations/${loc.slug}`}
                  className="rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-3 py-1.5 text-xs font-medium text-[var(--op-text)] transition hover:border-[var(--op-primary)] hover:text-[var(--op-primary)]"
                >
                  {loc.label}
                </Link>
              ))}
            </div>
          </motion.div>

          {/* Search Bar Card */}
          <form
            onSubmit={handleSearch}
            className="mt-10 rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-4 shadow-lg sm:p-5"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="inline-flex rounded-xl bg-[var(--op-bg)] p-1">
                <button
                  type="button"
                  onClick={() => setPurpose('sale')}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    purpose === 'sale'
                      ? 'bg-[var(--op-surface)] text-[var(--op-primary)] shadow-sm'
                      : 'text-[var(--op-muted)] hover:text-[var(--op-text)]'
                  }`}
                >
                  {t.hero.forSale}
                </button>
                <button
                  type="button"
                  onClick={() => setPurpose('rent')}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    purpose === 'rent'
                      ? 'bg-[var(--op-surface)] text-[var(--op-primary)] shadow-sm'
                      : 'text-[var(--op-muted)] hover:text-[var(--op-text)]'
                  }`}
                >
                  {t.hero.forRent}
                </button>
              </div>

              <Link
                href="/properties?view=map"
                className="hidden items-center gap-1.5 rounded-lg border border-[var(--op-border)] px-3 py-2 text-xs font-semibold text-[var(--op-text)] transition hover:border-[var(--op-primary)] sm:inline-flex"
              >
                <Compass className="h-3.5 w-3.5 text-[var(--op-primary)]" />
                {t.hero.useMyLocation}
              </Link>
            </div>

            <div className="grid gap-3 md:grid-cols-5">
              <select
                value={locationSlug}
                onChange={(e) => setLocationSlug(e.target.value)}
                aria-label={t.hero.locationPlaceholder}
                className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)] focus:border-[var(--op-primary)] focus:outline-none md:col-span-2"
              >
                <option value="all">{t.hero.allLocations}</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.slug}>
                    {pick(loc.name, locale)}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder={t.hero.minPrice}
                className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)] focus:border-[var(--op-primary)] focus:outline-none"
              />

              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={t.hero.maxPrice}
                className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)] focus:border-[var(--op-primary)] focus:outline-none"
              />

              <div className="flex gap-2">
                <select
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  aria-label={t.hero.anyBeds}
                  className="h-11 flex-1 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)] focus:border-[var(--op-primary)] focus:outline-none"
                >
                  <option value="">{t.hero.anyBeds}</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {t.hero.bedsPlus.replace('{count}', String(n))}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#146356] px-5 text-sm font-semibold text-white transition hover:bg-[#0f4d42]"
                >
                  <Search className="h-4 w-4" />
                  <span>{t.hero.search}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Residences */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[var(--op-text)] sm:text-3xl">{t.home.featuredTitle}</h2>
            <p className="mt-1.5 text-sm text-[var(--op-muted)]">{t.home.featuredSub}</p>
          </div>
          <Link
            href="/properties"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--op-primary)] hover:underline"
          >
            {t.home.viewAll}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredProperties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      </section>

      {/* Browse by Location */}
      <section className="border-y border-[var(--op-border)] bg-[var(--op-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[var(--op-text)] sm:text-3xl">
                {t.home.browseByLocation}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--op-muted)]">{t.home.browseByLocationSub}</p>
            </div>
            <Link
              href="/locations"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--op-primary)] hover:underline"
            >
              {t.home.viewAll}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredLocations.map((loc) => {
              const count = published.filter(
                (p) => p.locationId === loc.id || (loc.slug === 'muscat' && p.locationId >= 40 && p.locationId <= 48),
              ).length
              return (
                <Link
                  key={loc.id}
                  href={`/locations/${loc.slug}`}
                  className="group relative flex h-48 overflow-hidden rounded-2xl border border-[var(--op-border)]"
                >
                  <Image
                    src={mediaUrl(loc.image)}
                    alt={pick(loc.name, locale)}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
                  <div className="relative mt-auto flex w-full items-end justify-between p-5 text-white">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-white/80">
                        <MapPin className="h-3.5 w-3.5 text-[#c6a664]" />
                        <span className="uppercase tracking-wider">{loc.type}</span>
                      </div>
                      <h3 className="mt-1 text-lg font-bold">{pick(loc.name, locale)}</h3>
                    </div>
                    <span className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur">
                      {t.home.listingsCount.replace('{count}', String(count))}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Signature Developments */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[var(--op-text)] sm:text-3xl">{t.home.projectsTitle}</h2>
            <p className="mt-1.5 text-sm text-[var(--op-muted)]">{t.home.projectsSub}</p>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--op-primary)] hover:underline"
          >
            {t.home.viewAll}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {projects.slice(0, 4).map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] transition hover:shadow-md sm:flex-row"
            >
              <div className="relative h-52 w-full shrink-0 sm:h-auto sm:w-52">
                <Image
                  src={mediaUrl(project.heroImage)}
                  alt={pick(project.name, locale)}
                  fill
                  sizes="(max-width: 640px) 100vw, 220px"
                  referrerPolicy="no-referrer"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-xs font-medium text-[var(--op-muted)]">
                  <span className="uppercase">{project.ownershipType}</span>
                  <span>{project.constructionProgress}%</span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-[var(--op-text)] group-hover:text-[var(--op-primary)]">
                  {pick(project.name, locale)}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-[var(--op-muted)]">
                  {pick(project.shortDescription, locale)}
                </p>
                <div className="mt-auto pt-4 text-sm font-bold text-[var(--op-primary)]">
                  {locale === 'ar' ? 'يبدأ من ' : 'From '}
                  {formatCompactOMR(project.startingPrice, locale)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Listings */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[var(--op-text)] sm:text-3xl">{t.home.latestTitle}</h2>
            <p className="mt-1.5 text-sm text-[var(--op-muted)]">{t.home.latestSub}</p>
          </div>
          <Link
            href="/properties"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--op-primary)] hover:underline"
          >
            {t.home.viewAll}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {latestProperties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      </section>

      {/* Trust Pillars & CTA */}
      <section className="border-t border-[var(--op-border)] bg-[var(--op-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-[var(--op-text)] sm:text-3xl">{t.home.whyTitle}</h2>
            <p className="mt-2 text-sm text-[var(--op-muted)]">{t.home.whySub}</p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {t.home.whyCards.map((card, idx) => {
              const Icon = idx === 0 ? Building2 : idx === 1 ? Users : ShieldCheck
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-bg)] p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#146356]/10 text-[var(--op-primary)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[var(--op-text)]">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--op-muted)]">{card.desc}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#146356] p-8 text-white sm:flex-row sm:items-center">
            <div>
              <h3 className="text-xl font-bold sm:text-2xl">{t.home.ctaTitle}</h3>
              <p className="mt-1.5 text-sm text-white/85">{t.home.ctaDesc}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/contact"
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#146356] transition hover:bg-slate-100"
              >
                {t.home.ctaButton}
              </Link>
              <Link
                href="/become-an-agent"
                className="rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t.home.becomeAgent}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
