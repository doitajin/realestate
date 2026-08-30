import React from 'react'
import { Eyebrow } from '@/components/primitives/Eyebrow'

export function ProjectOverviewSection({
  shortDescription,
  description,
}: {
  shortDescription?: string | null
  description?: string | null
}) {
  if (!shortDescription && !description) return null
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Eyebrow>Vision &amp; Concept</Eyebrow>
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">Architectural Masterpiece</h2>
      </div>
      {shortDescription && (
        <p className="text-lg font-medium leading-relaxed text-base-content">{shortDescription}</p>
      )}
      {description && (
        <div className="prose prose-base max-w-none whitespace-pre-line text-justify text-base-content/80 leading-relaxed">
          {description}
        </div>
      )}
    </section>
  )
}
