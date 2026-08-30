import Link from 'next/link'
import React from 'react'

export function SectionHeader({
  title,
  link,
  eyebrow,
  description,
  action,
}: {
  title: string
  link?: { href: string; label: string }
  eyebrow?: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="h-px w-6 bg-primary/60" />
            {eyebrow}
          </span>
        ) : null}
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h2>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm text-base-content/70">{description}</p>
        ) : null}
      </div>
      {link && (
        <Link href={link.href} className="link link-primary font-medium">
          {link.label}
        </Link>
      )}
      {action}
    </div>
  )
}
