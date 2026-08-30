import React from 'react'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  stats,
  className = '',
}: {
  eyebrow?: string
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  stats?: React.ReactNode
  className?: string
}) {
  return (
    <header
      className={`flex flex-col gap-3 border-b border-base-200 pb-8 md:flex-row md:items-end md:justify-between ${className}`}
    >
      <div className="flex max-w-2xl flex-col gap-3">
        {eyebrow ? (
          <div className="flex items-center gap-2">
            <span className="badge badge-sm badge-outline gap-1 text-xs font-semibold text-primary">
              {eyebrow}
            </span>
          </div>
        ) : null}
        <h1 className="font-display text-3xl font-bold tracking-tight text-base-content sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        {description ? (
          <p className="text-base leading-relaxed text-base-content/70 sm:text-lg">{description}</p>
        ) : null}
      </div>
      {(actions || stats) && (
        <div className="flex flex-wrap items-center gap-3">{stats}</div>
      )}
    </header>
  )
}
