import React from 'react'

export type ContentSection = { title: string; body: string }

export function ContentPage({
  title,
  badge,
  sections,
}: {
  title: string
  badge?: string
  sections: ContentSection[]
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <header className="space-y-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {badge && <span className="badge badge-soft">{badge}</span>}
      </header>

      <div className="mt-8 space-y-8">
        {sections.map((section) => (
          <section key={section.title} className="space-y-2">
            <h2 className="font-display text-xl font-semibold">{section.title}</h2>
            <p className="leading-relaxed text-base-content/75">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
