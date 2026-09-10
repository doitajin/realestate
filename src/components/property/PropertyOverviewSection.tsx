import React from 'react'
import { Eyebrow } from '@/components/primitives/Eyebrow'

export function PropertyOverviewSection({
  shortDescription,
  description,
}: {
  shortDescription?: string | null
  description?: string | null
}) {
  if (!shortDescription && !description) return null
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-base-200/80 p-4 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-1">
        <Eyebrow>Overview</Eyebrow>
        <h2>About This Residence</h2>
      </div>
      {shortDescription && (
        <p className="text-base font-medium leading-relaxed text-base-content sm:text-lg">{shortDescription}</p>
      )}
      {description && (
        <div className="prose prose-base max-w-none whitespace-pre-line text-justify text-base-content/80 leading-relaxed">
          {description}
        </div>
      )}
    </section>
  )
}
