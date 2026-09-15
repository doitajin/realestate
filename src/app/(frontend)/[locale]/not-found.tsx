import Link from 'next/link'
import React from 'react'
import { getTranslations, getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

export default async function NotFound() {
  const [locale, tErrors, tHome, tNav] = await Promise.all([
    getLocale(),
    getTranslations('errors'),
    getTranslations('home'),
    getTranslations('nav'),
  ])

  const localize = (path: string) => getLocalizedPath(locale, path)

  const quickLinks = [
    { href: '/properties', label: tNav('properties') },
    { href: '/projects', label: tNav('projects') },
    { href: '/agents', label: tNav('agents') },
    { href: '/locations', label: tNav('locations') },
  ]

  return (
    <div className="relative flex min-h-[70vh] items-center justify-center overflow-hidden px-4 py-24">
      {/* Decorative 404 watermark */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center select-none"
        aria-hidden="true"
      >
        <span className="text-[12rem] font-bold leading-none text-primary/[0.06] sm:text-[16rem] md:text-[20rem]">
          404
        </span>
      </div>

      {/* Subtle grid pattern overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.025]"
        aria-hidden="true"
        style={{
          backgroundImage:
            'linear-gradient(var(--color-primary) 1px, transparent 1px), linear-gradient(90deg, var(--color-primary) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex max-w-xl flex-col items-center gap-6 text-center">
        {/* Badge */}
        <span className="badge badge-soft badge-primary gap-2 px-3 py-1.5 text-xs font-semibold">
          <span className="size-1.5 rounded-full bg-primary" />
          {tErrors('notFound')}
        </span>

        {/* Heading */}
        <h1 className="font-display text-4xl font-bold tracking-tight text-base-content sm:text-5xl">
          {tErrors('notFoundTitle')}
        </h1>

        {/* Description */}
        <p className="max-w-md text-base leading-relaxed text-base-content/60">
          {tErrors('notFoundDescription')}
        </p>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href={localize('/')} className="btn btn-primary">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" />
            </svg>
            {tErrors('goHome')}
          </Link>
          <Link href={localize('/properties')} className="btn btn-ghost">
            {tHome('heroCtaPrimary')}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="opacity-60"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </Link>
        </div>

        {/* Divider */}
        <div className="my-1 h-px w-16 bg-base-300" />

        {/* Quick links */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {quickLinks.map((link) => (
            <Link
              key={link.href}
              href={localize(link.href)}
              className="badge badge-outline border-base-300 px-3 py-2 font-medium transition-colors hover:border-primary hover:bg-primary hover:text-primary-content"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
