'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { BellPlus, ChevronLeft, ChevronRight, List, MapPin, RotateCcw, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { pick } from '@/lib/format'
import type { LocationItem, Property } from '@/lib/types'
import { OsmPropertyMap } from './OsmPropertyMap'
import { usePortal } from './PortalProvider'
import { PropertyCard } from './PropertyCard'

const PAGE_SIZE = 12

export function PropertySearchClient({
  properties: initialProperties,
  locations,
}: {
  properties: Property[]
  locations: LocationItem[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { locale, activeUser, showToast, t } = usePortal()

  const purpose = searchParams.get('purpose') || 'all'
  const propertyType = searchParams.get('propertyType') || 'all'
  const locationSlug = searchParams.get('location') || 'all'
  const furnishing = searchParams.get('furnishing') || 'all'
  const minPrice = searchParams.get('minPrice') || ''
  const maxPrice = searchParams.get('maxPrice') || ''
  const bedrooms = searchParams.get('bedrooms') || ''
  const sort = searchParams.get('sort') || 'newest'
  const queryText = searchParams.get('q') || ''
  const page = Math.max(1, Number(searchParams.get('page') || 1))
  const initialMapMode = searchParams.get('view') === 'map'

  const [showMap, setShowMap] = useState(initialMapMode)
  const [searchName, setSearchName] = useState('')
  const [selectedPinId, setSelectedPinId] = useState<number | null>(null)
  const [hoveredId, setHoveredId] = useState<number | null>(null)
  const [docs, setDocs] = useState<Property[]>(initialProperties.slice(0, PAGE_SIZE))
  const [totalDocs, setTotalDocs] = useState<number>(initialProperties.length)
  const [totalPages, setTotalPages] = useState<number>(Math.max(1, Math.ceil(initialProperties.length / PAGE_SIZE)))
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    const params = new URLSearchParams(searchParams.toString())
    params.set('limit', String(PAGE_SIZE))
    params.set('page', String(page))
    queueMicrotask(() => {
      if (active) setLoading(true)
    })
    fetch(`/api/properties?${params.toString()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { docs?: Property[]; totalDocs?: number; totalPages?: number } | null) => {
        if (!active || !json) return
        setDocs(json.docs || [])
        setTotalDocs(json.totalDocs ?? 0)
        setTotalPages(json.totalPages ?? 1)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, searchParams])

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString())
    if (!value || value === 'all') {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    if (key !== 'page') next.delete('page')
    router.push(`/properties?${next.toString()}`)
  }

  const resetFilters = () => {
    router.push('/properties')
  }

  const handleSaveSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeUser) {
      showToast(locale === 'ar' ? 'يرجى تسجيل الدخول لحفظ تنبيهات البحث' : 'Please sign in to save search alerts', 'info')
      return
    }
    if (!searchName.trim()) return
    const locObj = locations.find((l) => l.slug === locationSlug)
    const res = await fetch('/api/saved-searches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: searchName.trim(),
        purpose: purpose === 'all' ? undefined : purpose,
        propertyType: propertyType === 'all' ? undefined : propertyType,
        locationId: locObj?.id,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        bedrooms: bedrooms ? Number(bedrooms) : undefined,
      }),
    })
    if (res.ok) {
      setSearchName('')
      showToast(locale === 'ar' ? 'تم حفظ تنبيه البحث في لوحة التحكم' : 'Saved search alert created')
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-[var(--op-text)]">{t.search.title}</h1>
          <p className="mt-1.5 text-sm text-[var(--op-muted)]">{t.search.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              showMap
                ? 'border-[var(--op-primary)] bg-[#146356] text-white'
                : 'border-[var(--op-border)] bg-[var(--op-surface)] text-[var(--op-text)]'
            }`}
          >
            {showMap ? <List className="h-4 w-4" /> : <MapPin className="h-4 w-4 text-[var(--op-primary)]" />}
            <span>{showMap ? (locale === 'ar' ? 'عرض الشبكة' : 'Grid View') : (locale === 'ar' ? 'خريطة تفاعلية' : 'Interactive Map')}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-3.5 start-3 h-4 w-4 text-[var(--op-muted)]" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder={locale === 'ar' ? 'بحث بالكلمة أو المرجع...' : 'Keyword or PROP reference...'}
              className="h-11 w-full rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] ps-9 pe-3 text-sm text-[var(--op-text)] focus:border-[var(--op-primary)] focus:outline-none"
            />
          </div>

          <select
            value={purpose}
            onChange={(e) => updateParam('purpose', e.target.value)}
            aria-label={t.search.purpose}
            className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
          >
            <option value="all">{t.search.purpose}: {t.search.allPurposes}</option>
            <option value="sale">{t.hero.forSale}</option>
            <option value="rent">{t.hero.forRent}</option>
          </select>

          <select
            value={propertyType}
            onChange={(e) => updateParam('propertyType', e.target.value)}
            aria-label={t.search.propertyType}
            className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
          >
            <option value="all">{t.search.allTypes}</option>
            {(['villa', 'apartment', 'penthouse', 'townhouse', 'office', 'plot'] as const).map((type) => (
              <option key={type} value={type}>
                {t.enums[type]}
              </option>
            ))}
          </select>

          <select
            value={locationSlug}
            onChange={(e) => updateParam('location', e.target.value)}
            aria-label={t.search.location}
            className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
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
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            placeholder={t.hero.minPrice}
            className="tabular-nums h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
          />

          <input
            type="number"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            placeholder={t.hero.maxPrice}
            className="tabular-nums h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
          />

          <select
            value={bedrooms}
            onChange={(e) => updateParam('bedrooms', e.target.value)}
            aria-label={t.hero.anyBeds}
            className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
          >
            <option value="">{t.hero.anyBeds}</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {t.hero.bedsPlus.replace('{count}', String(n))}
              </option>
            ))}
          </select>

          <select
            value={furnishing}
            onChange={(e) => updateParam('furnishing', e.target.value)}
            aria-label={t.search.furnishing}
            className="h-11 rounded-xl border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-sm text-[var(--op-text)]"
          >
            <option value="all">{t.search.allFurnishing}</option>
            <option value="fully_furnished">{t.enums.fully_furnished}</option>
            <option value="semi_furnished">{t.enums.semi_furnished}</option>
            <option value="unfurnished">{t.enums.unfurnished}</option>
          </select>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-3 border-t border-[var(--op-border)] pt-4 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums text-sm font-semibold text-[var(--op-text)]">
              {t.search.resultsCount.replace('{count}', String(totalDocs))}
            </span>
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              aria-label={t.search.sortBy}
              className="h-9 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-2.5 text-xs font-medium text-[var(--op-text)]"
            >
              <option value="newest">{t.search.sortNewest}</option>
              <option value="price-asc">{t.search.sortPriceAsc}</option>
              <option value="price-desc">{t.search.sortPriceDesc}</option>
              <option value="area-desc">{t.search.sortAreaDesc}</option>
            </select>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--op-border)] px-3 text-xs font-medium text-[var(--op-muted)] hover:text-[var(--op-text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.search.resetFilters}</span>
            </button>
          </div>

          <form onSubmit={handleSaveSearch} className="flex items-center gap-2">
            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder={t.search.saveSearchPlaceholder}
              className="h-9 w-52 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs text-[var(--op-text)]"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#c6a664] px-3.5 text-xs font-bold text-slate-950 transition hover:brightness-95"
            >
              <BellPlus className="h-3.5 w-3.5" />
              <span>{t.search.saveSearchBtn}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Interactive OpenStreetMap Explorer */}
      {showMap && (
        <div className="mt-6">
          <OsmPropertyMap
            properties={docs}
            locale={locale}
            selectedId={selectedPinId}
            hoveredId={hoveredId}
            onSelect={setSelectedPinId}
          />
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)]"
            />
          ))}
        </div>
      ) : docs.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] px-6 py-16 text-center">
          <h2 className="text-lg font-bold text-[var(--op-text)]">{t.search.emptyTitle}</h2>
          <p className="mt-2 text-sm text-[var(--op-muted)]">{t.search.emptyDesc}</p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl bg-[#146356] px-5 py-2.5 text-sm font-semibold text-white"
            >
              {t.search.resetFilters}
            </button>
            <Link
              href="/contact"
              className="rounded-xl border border-[var(--op-border)] px-5 py-2.5 text-sm font-semibold text-[var(--op-text)]"
            >
              {t.home.ctaButton}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {docs.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                highlighted={selectedPinId === property.id || hoveredId === property.id}
                onHover={setHoveredId}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateParam('page', String(page - 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs font-semibold text-[var(--op-text)] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>{locale === 'ar' ? 'السابق' : 'Previous'}</span>
              </button>
              <span className="tabular-nums px-3 text-xs font-semibold text-[var(--op-muted)]">
                {locale === 'ar' ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => updateParam('page', String(page + 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-3 text-xs font-semibold text-[var(--op-text)] disabled:opacity-40"
              >
                <span>{locale === 'ar' ? 'التالي' : 'Next'}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
