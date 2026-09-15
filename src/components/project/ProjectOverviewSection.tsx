import React from 'react'
import { getTranslations } from 'next-intl/server'
import { Eyebrow } from '@/components/primitives/Eyebrow'

export async function ProjectOverviewSection({
  shortDescription,
  description,
}: {
  shortDescription?: string | null
  description?: string | null
}) {
  if (!shortDescription && !description) return null
  const t = await getTranslations('projects')
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Eyebrow>{t('visionEyebrow')}</Eyebrow>
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">{t('visionHeading')}</h2>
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
