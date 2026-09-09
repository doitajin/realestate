'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { pickLocalized } from '@/i18n/localized'
import { getLocalizedPath } from '@/i18n/path'
import { RiMapPin2Line, RiBuilding4Line } from 'react-icons/ri'

const STATUS_KEYS: Record<string, string> = {
  active: 'statusActive',
  completed: 'statusCompleted',
  planning: 'statusPlanning',
  upcoming: 'statusUpcoming',
}

const STATUS_BADGE: Record<string, string> = {
  completed: 'badge-success',
  active: 'badge-primary',
  upcoming: 'badge-info',
  planning: 'badge-neutral',
}

export const ProjectCard = ({ project }: { project: any }) => {
  const t = useTranslations('projects')
  const locale = useLocale()
  const name = pickLocalized(project.name as any, locale)
  const location = pickLocalized(project.location?.name as any, locale)
  const statusKey = STATUS_KEYS[project.status] ?? 'statusPlanning'
  const statusBadge = STATUS_BADGE[project.status] ?? 'badge-neutral'
  const imageUrl = project.heroImage?.url
  const href = getLocalizedPath(locale, `/projects/${project.slug}`)

  return (
    <Link
      href={href}
      className="card group relative overflow-hidden bg-base-100 rounded-[var(--radius-card)] shadow-[var(--shadow-soft)] ring-1 ring-base-300/50 transition-all duration-[400ms] ease-[var(--ease-haptic)] hover:shadow-[var(--shadow-lift)] hover:-translate-y-0.5 hover:ring-primary/30 no-underline"
    >
      {/* ── 1. Hero image ──────────────────────────────────────────────────── */}
      <figure className="relative aspect-[16/10] w-full overflow-hidden bg-base-200 m-0">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-[600ms] ease-[var(--ease-haptic)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/10 via-base-200 to-base-300 text-primary p-6 text-center">
            <RiBuilding4Line size={40} className="opacity-60" aria-hidden="true" />
            <span className="text-xs font-bold tracking-widest uppercase text-primary/60">Master Development</span>
          </div>
        )}

        {/* gradient scrim at bottom for potential future overlay use */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-neutral/50 to-transparent z-10" />

        {/* ── 1a. Status + featured badges */}
        <div className="absolute top-3 left-3 flex gap-1.5 z-20">
          <span className={`badge badge-sm font-medium ${statusBadge}`}>
            {t(statusKey)}
          </span>
          {project.featured && (
            <span className="badge badge-sm badge-warning">{t('featured')}</span>
          )}
        </div>
      </figure>

      {/* ── 2. Card body ──────────────────────────────────────────────────── */}
      <div className="p-4 pb-4 flex flex-col gap-2.5">

        {/* ── 2a. Location ──────────────────────────────────────────────── */}
        {location && (
          <div className="flex items-center gap-1 text-xs text-base-content/50 font-medium -mb-0.5">
            <RiMapPin2Line className="shrink-0 text-primary" size={13} />
            <span className="truncate">{location}</span>
          </div>
        )}

        {/* ── 2b. Project name ──────────────────────────────────────────── */}
        <h3 className="font-display text-base font-semibold text-base-content leading-snug line-clamp-2">
          {name}
        </h3>

        {/* ── 2c. Stats row ─────────────────────────────────────────────── */}
        {project.totalUnits && (
          <div className="flex items-center gap-0 pt-2.5 border-t border-base-200">
            <span className="flex items-center gap-1 text-xs text-base-content/60 font-medium">
              <RiBuilding4Line className="shrink-0 text-primary" size={13} />
              {project.totalUnits} {t('units')}
            </span>
          </div>
        )}
      </div>
    </Link>
  )
}