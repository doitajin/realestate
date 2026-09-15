import React from 'react'
import { getTranslations } from 'next-intl/server'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import { getEmbedVideoUrl } from '@/lib/embed'

export type VirtualTour = { id?: string | number; tourUrl?: string }
export type VideoItem = { id?: string | number; videoUrl?: string; caption?: string; provider?: string }

/**
 * Shared by the property and project detail pages. `eyebrow`/`heading` are
 * overridden by the project page; the defaults come from the catalog so an
 * untranslated English literal can never ship onto `/ar`.
 */
export async function MediaEmbedList({
  virtualTours,
  videos,
  title,
  eyebrow,
  heading,
}: {
  virtualTours: VirtualTour[]
  videos: VideoItem[]
  title: string
  eyebrow?: string
  heading?: string
}) {
  if (virtualTours.length === 0 && videos.length === 0) return null
  const t = await getTranslations('properties')
  const resolvedEyebrow = eyebrow ?? t('mediaEyebrow')
  const resolvedHeading = heading ?? t('mediaHeading')
  return (
    <section className="flex flex-col gap-6 rounded-3xl bg-base-200/80 p-4 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-1">
        <Eyebrow>{resolvedEyebrow}</Eyebrow>
        <h2>{resolvedHeading}</h2>
        <p className="text-sm text-base-content/70">{t('mediaBody')}</p>
      </div>

      <div className="flex flex-col gap-6">
        {virtualTours.map((vt, i) => (
          <div
            key={vt.id ?? i}
            className="overflow-hidden rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5"
          >
            <div className="aspect-[16/9] w-full overflow-hidden rounded-[calc(1.5rem-0.375rem)] bg-black">
              <iframe
                src={vt.tourUrl}
                title={t('tour360Title', { name: title })}
                className="h-full w-full border-0"
                allowFullScreen
              />
            </div>
          </div>
        ))}

        {videos.map((vid, i) => {
          const embedUrl = getEmbedVideoUrl(vid.videoUrl ?? '', vid.provider)
          return (
            <div
              key={vid.id ?? i}
              className="overflow-hidden rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5"
            >
              <div className="aspect-[16/9] w-full overflow-hidden rounded-[calc(1.5rem-0.375rem)] bg-black">
                {embedUrl ? (
                  <iframe
                    src={embedUrl}
                    title={vid.caption || t('videoTitle', { name: title })}
                    className="h-full w-full border-0"
                    allowFullScreen
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-white">
                    <a href={vid.videoUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                      {t('watchVideo')} ↗
                    </a>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
