'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { mediaUrl } from '@/lib/mediaUrl'

export interface ProjectGalleryProps {
  heroImage?: any
  gallery?: any[]
  title: string
  locationName?: string
  completionStatus?: string
  status?: string
  featured?: boolean
}

export function ProjectGallery({
  heroImage,
  gallery = [],
  title,
  locationName,
  completionStatus,
  status,
  featured,
}: ProjectGalleryProps) {
  // Combine hero image with gallery items avoiding duplicates
  const allMedia: any[] = []
  if (heroImage && heroImage.url) {
    allMedia.push(heroImage)
  }
  if (Array.isArray(gallery)) {
    for (const item of gallery) {
      if (item && item.url && (!heroImage || item.id !== heroImage.id)) {
        allMedia.push(item)
      }
    }
  }

  const [activeIdx, setActiveIdx] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIdx, setLightboxIdx] = useState(0)
  const touchX = useRef<number | null>(null)

  const count = allMedia.length
  const currentMedia = allMedia[activeIdx]

  const go = useCallback(
    (next: number) => {
      if (count < 2) return
      setActiveIdx((next + count) % count)
    },
    [count],
  )

  const openLightbox = (index: number) => {
    setLightboxIdx(index)
    setLightboxOpen(true)
  }

  useEffect(() => {
    if (!lightboxOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false)
      if (e.key === 'ArrowRight') setLightboxIdx((prev) => (prev + 1) % count)
      if (e.key === 'ArrowLeft') setLightboxIdx((prev) => (prev - 1 + count) % count)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxOpen, count])

  const t = useTranslations('projects')

  if (count === 0) {
    return (
      <div className="relative flex aspect-[21/9] min-h-[320px] w-full flex-col items-center justify-center rounded-box border border-base-300 bg-base-200 p-8 text-base-content/60">
        <svg
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mb-3 opacity-50"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
        <span className="text-sm font-medium">{t('noPhotosTitle')}</span>
        <span className="text-xs text-center max-w-[280px] mt-1">{t('noPhotosDesc')}</span>
      </div>
    )
  }

  const mainSrc = mediaUrl(currentMedia, 'large') || mediaUrl(currentMedia)

  return (
    <div className="flex flex-col gap-3">
      <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-box bg-base-200 shadow-sm ring-1 ring-base-300/60">
        {mainSrc && (
          <Image
            key={activeIdx}
            src={mainSrc}
            alt={currentMedia.alt || `${title} view ${activeIdx + 1}`}
            fill
            priority
            sizes="(max-width: 1200px) 100vw, 1200px"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/30" />

        {/* Badges top left */}
        <div className="absolute left-4 top-4 z-10 flex flex-wrap gap-2 md:left-6 md:top-6">
          {status && (
            <span className="badge border-none bg-neutral/80 text-neutral-content backdrop-blur-md">
              {status.replace(/_/g, ' ')}
            </span>
          )}
          {completionStatus && (
            <span className="badge border-none bg-primary/90 text-primary-content backdrop-blur-md">
              {completionStatus.replace(/_/g, ' ')}
            </span>
          )}
          {featured && (
            <span className="badge text-warning border-none backdrop-blur-md">Featured</span>
          )}
        </div>

        {/* Counter + fullscreen button bottom right */}
        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2 md:bottom-6 md:right-6">
          <span className="badge border-white/15 bg-black/60 font-mono text-xs text-white">
            {activeIdx + 1} / {count} Photos
          </span>
          <button
            type="button"
            className="btn btn-circle btn-sm border-white/15 bg-black/60 text-white hover:bg-black/80"
            aria-label="Open Fullscreen Gallery"
            onClick={(e) => {
              e.stopPropagation()
              openLightbox(activeIdx)
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" x2="14" y1="3" y2="10" />
              <line x1="3" x2="10" y1="21" y2="14" />
            </svg>
          </button>
        </div>

        {/* Carousel Arrows */}
        {count > 1 && (
          <>
            <button
              type="button"
              className="btn btn-circle btn-sm absolute left-4 top-1/2 z-10 -translate-y-1/2 border-none bg-black/40 text-white opacity-0 transition-all duration-300 hover:bg-black/70 group-hover:opacity-100 md:btn-md"
              aria-label="Previous image"
              onClick={(e) => {
                e.stopPropagation()
                go(activeIdx - 1)
              }}
            >
              ❮
            </button>
            <button
              type="button"
              className="btn btn-circle btn-sm absolute right-4 top-1/2 z-10 -translate-y-1/2 border-none bg-black/40 text-white opacity-0 transition-all duration-300 hover:bg-black/70 group-hover:opacity-100 md:btn-md"
              aria-label="Next image"
              onClick={(e) => {
                e.stopPropagation()
                go(activeIdx + 1)
              }}
            >
              ❯
            </button>
          </>
        )}

        <button
          type="button"
          className="absolute inset-0 z-0"
          aria-label="Open fullscreen gallery"
          onClick={() => openLightbox(activeIdx)}
        />
      </div>

      {/* Thumbnail Strip */}
      {count > 1 && (
        <div className="flex gap-2.5 overflow-x-auto px-1 pb-1">
          {allMedia.map((m, i) => {
            const thumb = mediaUrl(m, 'thumbnail') || mediaUrl(m, 'card') || mediaUrl(m)
            if (!thumb) return null
            const isActive = i === activeIdx
            return (
              <button
                key={m?.id ?? i}
                type="button"
                onClick={() => setActiveIdx(i)}
                className={`relative h-14 w-20 flex-shrink-0 overflow-hidden rounded-box transition-all duration-200 md:h-16 md:w-24 ${isActive
                    ? 'scale-[1.02] ring-2 ring-primary shadow-sm'
                    : 'opacity-60 ring-1 ring-base-content/10 hover:opacity-100'
                  }`}
                aria-label={`View photo ${i + 1}`}
              >
                <Image
                  src={thumb}
                  alt={m?.alt || `${title} thumbnail ${i + 1}`}
                  fill
                  sizes="100px"
                  className="object-cover"
                />
              </button>
            )
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      <dialog
        className={`modal ${lightboxOpen ? 'modal-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="High Resolution Project Gallery"
      >
        <div className="modal-box flex max-h-[95vh] max-w-5xl flex-col bg-transparent p-0 shadow-none">
          <div className="z-10 flex items-center justify-between text-white/80">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
              {locationName && <p className="text-xs text-white/60">{locationName}</p>}
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-sm text-white/70">
                {lightboxIdx + 1} / {count}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="btn btn-circle btn-sm border-none bg-white/10 text-white hover:bg-white/20"
                aria-label="Close lightbox"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="relative my-4 flex min-h-0 w-full flex-1 items-center justify-center">
            {allMedia[lightboxIdx]?.url && (
              <Image
                src={mediaUrl(allMedia[lightboxIdx], 'large') || allMedia[lightboxIdx].url}
                alt={allMedia[lightboxIdx]?.alt || title}
                width={1600}
                height={1200}
                className="max-h-[75vh] w-auto max-w-full select-none rounded-box object-contain"
              />
            )}

            {count > 1 && (
              <>
                <button
                  type="button"
                  className="btn btn-circle absolute left-2 border-none bg-white/10 text-white hover:bg-white/25 md:left-6"
                  aria-label="Previous photo"
                  onClick={() => setLightboxIdx((prev) => (prev - 1 + count) % count)}
                >
                  ❮
                </button>
                <button
                  type="button"
                  className="btn btn-circle absolute right-2 border-none bg-white/10 text-white hover:bg-white/25 md:right-6"
                  aria-label="Next photo"
                  onClick={() => setLightboxIdx((prev) => (prev + 1) % count)}
                >
                  ❯
                </button>
              </>
            )}
          </div>

          {count > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto py-2">
              {allMedia.map((m, i) => (
                <button
                  key={m?.id ?? i}
                  type="button"
                  onClick={() => setLightboxIdx(i)}
                  className={`relative h-10 w-14 flex-shrink-0 overflow-hidden rounded-lg transition-all ${i === lightboxIdx ? 'scale-105 opacity-100 ring-2 ring-primary' : 'opacity-40 hover:opacity-80'
                    }`}
                >
                  <Image src={mediaUrl(m, 'thumbnail') || m.url} alt="" fill sizes="56px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <form method="dialog" className="modal-backdrop" onClick={() => setLightboxOpen(false)}>
          <button type="button">close</button>
        </form>
      </dialog>
    </div>
  )
}
