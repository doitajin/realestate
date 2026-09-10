import React from 'react'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import { getEmbedVideoUrl } from '@/lib/embed'

export type VirtualTour = { id?: string | number; tourUrl?: string }
export type VideoItem = { id?: string | number; videoUrl?: string; caption?: string; provider?: string }

export function MediaEmbedList({
  virtualTours,
  videos,
  title,
  eyebrow = 'Media Walkthrough',
  heading = 'Virtual Tour & Video Walkthrough',
}: {
  virtualTours: VirtualTour[]
  videos: VideoItem[]
  title: string
  eyebrow?: string
  heading?: string
}) {
  if (virtualTours.length === 0 && videos.length === 0) return null
  return (
    <section className="flex flex-col gap-6 rounded-3xl bg-base-200/80 p-4 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-1">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2>{heading}</h2>
        <p className="text-sm text-base-content/70">
          Explore the interior and walkthrough media for this property.
        </p>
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
                title={`${title} 360 Virtual Tour`}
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
                    title={vid.caption || `${title} Video`}
                    className="h-full w-full border-0"
                    allowFullScreen
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-white">
                    <a href={vid.videoUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                      Watch Video ↗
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
