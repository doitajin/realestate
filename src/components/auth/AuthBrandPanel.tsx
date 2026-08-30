import React from 'react'

export function AuthBrandPanel({
  eyebrow,
  title,
  description,
  bullets,
}: {
  eyebrow: string
  title: string
  description: string
  bullets: string[]
}) {
  return (
    <aside className="relative hidden overflow-hidden bg-primary text-primary-content lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      <div className="pointer-events-none absolute inset-0 opacity-20 [background:radial-gradient(60%_50%_at_80%_0%,white,transparent),radial-gradient(50%_40%_at_0%_100%,white,transparent)]" />
      <div className="relative">
        <span className="font-display text-2xl font-semibold tracking-tight">
          RealEstate<span className="opacity-70">.om</span>
        </span>
      </div>

      <div className="relative space-y-6">
        <div className="space-y-3">
          <span className="inline-flex rounded-full bg-primary-content/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            {eyebrow}
          </span>
          <h2 className="font-display text-3xl font-semibold leading-tight xl:text-4xl">{title}</h2>
          <p className="max-w-md text-primary-content/80">{description}</p>
        </div>

        <ul className="space-y-3">
          {bullets.map((item) => (
            <li key={item} className="flex items-center gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-content/20">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 12 4 4 10-10" />
                </svg>
              </span>
              <span className="text-primary-content/90">{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative">
        <span className="badge badge-soft badge-primary border-primary-content/20 bg-primary-content/10 text-primary-content">
          🏛️ Oman Real Estate Regulatory Standard
        </span>
      </div>
    </aside>
  )
}
