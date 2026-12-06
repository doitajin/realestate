'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Building2, CheckCircle2, Globe, Heart, Mail, MapPin, Phone, ShieldCheck, Star } from 'lucide-react'
import { formatCompactOMR, mediaUrl, pick } from '@/lib/format'
import type { AgentProfile, Developer, LocationItem, Project, Property } from '@/lib/types'
import { usePortal } from './PortalProvider'
import { PropertyCard } from './PropertyCard'

export function ProjectsGridClient({
  projects,
  developers,
}: {
  projects: Project[]
  developers: Developer[]
}) {
  const { locale, t } = usePortal()
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[var(--op-text)]">{t.home.projectsTitle}</h1>
      <p className="mt-1.5 text-sm text-[var(--op-muted)]">{t.home.projectsSub}</p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {projects.map((project) => {
          const dev = developers.find((d) => d.id === project.developerId)
          return (
            <Link
              key={project.id}
              href={`/projects/${project.slug}`}
              className="group overflow-hidden rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] transition hover:shadow-md"
            >
              <div className="relative h-60 w-full">
                <Image
                  src={mediaUrl(project.heroImage)}
                  alt={pick(project.name, locale)}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  referrerPolicy="no-referrer"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute top-3 start-3 flex gap-2">
                  <span className="rounded-md bg-[#146356] px-2.5 py-1 text-xs font-semibold text-white uppercase">
                    {project.ownershipType}
                  </span>
                  <span className="rounded-md bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white">
                    {project.constructionProgress}% {locale === 'ar' ? 'مكتمل' : 'Complete'}
                  </span>
                </div>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between text-xs text-[var(--op-muted)]">
                  <span>{dev ? pick(dev.name, locale) : ''}</span>
                  <span className="font-mono">{project.reference}</span>
                </div>
                <h2 className="mt-1.5 text-xl font-bold text-[var(--op-text)] group-hover:text-[var(--op-primary)]">
                  {pick(project.name, locale)}
                </h2>
                <p className="mt-2 text-sm text-[var(--op-muted)]">
                  {pick(project.shortDescription, locale)}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--op-border)] pt-4 text-sm">
                  <span className="font-extrabold text-[var(--op-primary)]">
                    {locale === 'ar' ? 'يبدأ من ' : 'Starting from '}
                    {formatCompactOMR(project.startingPrice, locale)}
                  </span>
                  <span className="text-xs font-medium text-[var(--op-muted)]">
                    {project.availableUnits} / {project.totalUnits}{' '}
                    {locale === 'ar' ? 'وحدة متاحة' : 'units available'}
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function ProjectDetailClient({
  project,
  developer,
  properties,
}: {
  project: Project
  developer?: Developer
  properties: Property[]
}) {
  const { locale, t } = usePortal()
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)]">
        <div className="relative h-72 w-full sm:h-96">
          <Image
            src={mediaUrl(project.heroImage)}
            alt={pick(project.name, locale)}
            fill
            priority
            sizes="100vw"
            referrerPolicy="no-referrer"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
          <div className="absolute bottom-6 start-6 end-6 text-white">
            <span className="rounded-md bg-[#c6a664] px-2.5 py-1 text-xs font-bold text-slate-950 uppercase">
              {project.ownershipType} · {project.reference}
            </span>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{pick(project.name, locale)}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
              <MapPin className="h-4 w-4 text-[#c6a664]" />
              {pick(project.locationName, locale)}
            </p>
          </div>
        </div>

        <div className="grid gap-8 p-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <p className="text-base leading-relaxed text-[var(--op-muted)]">
              {pick(project.description, locale)}
            </p>

            <div>
              <h2 className="text-lg font-bold text-[var(--op-text)]">
                {locale === 'ar' ? 'أبرز المزايا' : 'Project Highlights'}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.highlights.map((h) => (
                  <span
                    key={h.en}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#146356]/25 bg-[#146356]/5 px-3 py-1.5 text-xs font-semibold text-[var(--op-primary)]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {pick(h, locale)}
                  </span>
                ))}
              </div>
            </div>

            {project.milestones.length > 0 && (
              <div>
                <h2 className="text-lg font-bold text-[var(--op-text)]">
                  {locale === 'ar' ? 'مراحل التنفيذ' : 'Construction Milestones'}
                </h2>
                <div className="mt-3 space-y-3">
                  {project.milestones.map((m) => (
                    <div
                      key={m.title.en}
                      className="flex items-center justify-between rounded-xl border border-[var(--op-border)] p-3.5"
                    >
                      <div>
                        <div className="text-sm font-bold text-[var(--op-text)]">{pick(m.title, locale)}</div>
                        <div className="text-xs text-[var(--op-muted)]">{m.date}</div>
                      </div>
                      <span className="rounded-lg bg-[var(--op-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--op-primary)]">
                        {m.progress}% · {m.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--op-border)] bg-[var(--op-bg)] p-5">
            <div>
              <div className="text-xs text-[var(--op-muted)]">
                {locale === 'ar' ? 'نطاق الأسعار' : 'Price Range'}
              </div>
              <div className="mt-1 text-xl font-extrabold text-[var(--op-primary)]">
                {formatCompactOMR(project.startingPrice, locale)} –{' '}
                {formatCompactOMR(project.priceRangeMax, locale)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-[var(--op-muted)]">{locale === 'ar' ? 'الإجمالي' : 'Total Units'}</div>
                <div className="font-bold">{project.totalUnits}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--op-muted)]">{locale === 'ar' ? 'المتاح' : 'Available'}</div>
                <div className="font-bold text-[var(--op-primary)]">{project.availableUnits}</div>
              </div>
            </div>
            {developer && (
              <div className="border-t border-[var(--op-border)] pt-3">
                <div className="text-xs text-[var(--op-muted)]">{t.nav.developers}</div>
                <Link
                  href={`/developers/${developer.slug}`}
                  className="mt-1 block font-bold text-[var(--op-primary)] hover:underline"
                >
                  {pick(developer.name, locale)}
                </Link>
              </div>
            )}
            {project.mohupRegistrationNumber && (
              <div className="text-xs text-[var(--op-muted)]">
                MOHUP Reg: <span className="font-mono">{project.mohupRegistrationNumber}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {properties.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-6 text-2xl font-bold text-[var(--op-text)]">
            {locale === 'ar' ? 'الوحدات المتاحة في هذا المشروع' : 'Available Units in This Project'}
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {properties.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function DevelopersGridClient({
  developers,
  projects,
}: {
  developers: Developer[]
  projects: Project[]
}) {
  const { locale, t } = usePortal()
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[var(--op-text)]">{t.nav.developers}</h1>
      <p className="mt-1.5 text-sm text-[var(--op-muted)]">
        {locale === 'ar'
          ? 'مطورون عقاريون مرخصون يبنون أبرز المجتمعات السكنية والتجارية في عُمان.'
          : 'Licensed Omani master developers delivering coastal, golf, and commercial landmarks.'}
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {developers.map((dev) => {
          const activeProjects = projects.filter((p) => p.developerId === dev.id)
          return (
            <Link
              key={dev.id}
              href={`/developers/${dev.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] transition hover:shadow-md"
            >
              <div className="relative h-44 w-full">
                <Image
                  src={mediaUrl(dev.logoImage)}
                  alt={pick(dev.name, locale)}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  referrerPolicy="no-referrer"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-xs text-[var(--op-muted)]">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <ShieldCheck className="h-3.5 w-3.5 text-[var(--op-primary)]" />
                    {dev.licenseNumber}
                  </span>
                  <span>Est. {dev.foundedYear}</span>
                </div>
                <h2 className="mt-2 text-lg font-bold text-[var(--op-text)] group-hover:text-[var(--op-primary)]">
                  {pick(dev.name, locale)}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm text-[var(--op-muted)]">
                  {pick(dev.description, locale)}
                </p>
                <div className="mt-auto flex items-center justify-between border-t border-[var(--op-border)] pt-4 text-xs font-semibold text-[var(--op-primary)]">
                  <span>{pick(dev.headquarters, locale)}</span>
                  <span>
                    {activeProjects.length} {locale === 'ar' ? 'مشاريع' : 'projects'}
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function DeveloperDetailClient({
  developer,
  projects,
}: {
  developer: Developer
  projects: Project[]
}) {
  const { locale } = usePortal()
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--op-primary)]">
              <Building2 className="h-4 w-4" />
              {developer.licenseNumber}
            </div>
            <h1 className="mt-2 text-3xl font-extrabold text-[var(--op-text)]">
              {pick(developer.name, locale)}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--op-muted)]">
              {pick(developer.description, locale)}
            </p>
          </div>
          <a
            href={developer.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--op-border)] px-4 py-2 text-sm font-semibold text-[var(--op-text)] hover:border-[var(--op-primary)]"
          >
            <Globe className="h-4 w-4 text-[var(--op-primary)]" />
            {developer.website.replace('https://', '')}
          </a>
        </div>
      </div>

      <h2 className="mt-10 mb-5 text-2xl font-bold text-[var(--op-text)]">
        {locale === 'ar' ? 'مشاريع المطور' : 'Developments by This Developer'}
      </h2>
      <div className="grid gap-6 md:grid-cols-2">
        {projects.map((project) => (
          <Link
            key={project.id}
            href={`/projects/${project.slug}`}
            className="flex gap-4 rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-4 hover:shadow-md"
          >
            <div className="relative h-28 w-36 shrink-0 overflow-hidden rounded-xl">
              <Image
                src={mediaUrl(project.heroImage)}
                alt={pick(project.name, locale)}
                fill
                sizes="144px"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
            <div>
              <h3 className="font-bold text-[var(--op-text)]">{pick(project.name, locale)}</h3>
              <p className="mt-1 text-xs text-[var(--op-muted)]">{pick(project.shortDescription, locale)}</p>
              <div className="mt-3 text-sm font-bold text-[var(--op-primary)]">
                {formatCompactOMR(project.startingPrice, locale)}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

export function LocationsGridClient({
  locations,
  properties,
}: {
  locations: LocationItem[]
  properties: Property[]
}) {
  const { locale, t } = usePortal()
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[var(--op-text)]">{t.nav.locations}</h1>
      <p className="mt-1.5 text-sm text-[var(--op-muted)]">{t.home.browseByLocationSub}</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {locations.map((loc) => {
          const count = properties.filter(
            (p) =>
              p.status === 'published' &&
              (p.locationId === loc.id || (loc.slug === 'muscat' && p.locationId >= 40 && p.locationId <= 48)),
          ).length
          return (
            <Link
              key={loc.id}
              href={`/locations/${loc.slug}`}
              className="group overflow-hidden rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] transition hover:shadow-md"
            >
              <div className="relative h-48 w-full">
                <Image
                  src={mediaUrl(loc.image)}
                  alt={pick(loc.name, locale)}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  referrerPolicy="no-referrer"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--op-primary)]">
                  <span className="uppercase">{loc.type}</span>
                  <span>{t.home.listingsCount.replace('{count}', String(count))}</span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-[var(--op-text)]">{pick(loc.name, locale)}</h2>
                <p className="mt-2 line-clamp-2 text-sm text-[var(--op-muted)]">
                  {pick(loc.description, locale)}
                </p>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function LocationDetailClient({
  location,
  properties,
}: {
  location: LocationItem
  properties: Property[]
}) {
  const { locale, t } = usePortal()
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-6 sm:p-8">
        <div className="text-xs font-semibold uppercase text-[var(--op-primary)]">{location.type}</div>
        <h1 className="mt-1 text-3xl font-extrabold text-[var(--op-text)]">
          {pick(location.name, locale)}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[var(--op-muted)]">
          {pick(location.description, locale)}
        </p>
      </div>

      <div className="mt-8">
        <h2 className="mb-6 text-xl font-bold text-[var(--op-text)]">
          {t.home.listingsCount.replace('{count}', String(properties.length))}
        </h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function AgentsGridClient({ agents }: { agents: AgentProfile[] }) {
  const { locale, t } = usePortal()
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-[var(--op-text)]">{t.nav.agents}</h1>
          <p className="mt-1.5 text-sm text-[var(--op-muted)]">
            {locale === 'ar'
              ? 'مستشارون عقاريون مرخصون بموجب المرسوم السلطاني ٧٩/٢٠٢٥.'
              : 'Licensed in-house Oman Property advisors regulated under RD 79/2025.'}
          </p>
        </div>
        <Link
          href="/become-an-agent"
          className="inline-flex items-center justify-center rounded-xl bg-[#146356] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f4d42]"
        >
          {t.home.becomeAgent}
        </Link>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="flex flex-col rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-5"
          >
            <div className="flex flex-col items-center text-center">
              <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-[var(--op-primary)]/25">
                <Image
                  src={mediaUrl(agent.photo)}
                  alt={pick(agent.name, locale)}
                  fill
                  sizes="96px"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--op-text)]">{pick(agent.name, locale)}</h2>
              <p className="mt-1 text-xs font-medium text-[var(--op-primary)]">{pick(agent.title, locale)}</p>
              <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                {agent.ratingSummary.average} ({agent.ratingSummary.count})
              </div>
            </div>

            <p className="mt-4 line-clamp-3 text-xs leading-relaxed text-[var(--op-muted)]">
              {pick(agent.bio, locale)}
            </p>

            <div className="mt-4 space-y-1.5 border-t border-[var(--op-border)] pt-3 text-xs text-[var(--op-muted)]">
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--op-primary)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {agent.licenseNumber}
              </div>
              <div className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                <span dir="ltr">{agent.phone}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                <span className="truncate">{agent.email}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function FavoritesClient({ properties }: { properties: Property[] }) {
  const { locale, favoriteIds, t } = usePortal()
  const saved = properties.filter((p) => favoriteIds.includes(p.id))

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[var(--op-text)]">{t.nav.favorites}</h1>
      <p className="mt-1.5 text-sm text-[var(--op-muted)]">
        {locale === 'ar'
          ? 'العقارات المحفوظة للمقارنة وحجز المعاينات.'
          : 'Your shortlisted properties saved for comparison and private viewings.'}
      </p>

      {saved.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[var(--op-border)] bg-[var(--op-surface)] p-12 text-center">
          <Heart className="mx-auto h-10 w-10 text-[var(--op-muted)]" />
          <h2 className="mt-3 text-lg font-bold text-[var(--op-text)]">
            {locale === 'ar' ? 'لا توجد عقارات محفوظة بعد' : 'No saved favorites yet'}
          </h2>
          <Link
            href="/properties"
            className="mt-5 inline-flex rounded-xl bg-[#146356] px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t.nav.properties}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {saved.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      )}
    </div>
  )
}
