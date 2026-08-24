'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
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
      const wrapped = (next + count) % count
      setActiveIdx(wrapped)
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

  if (count === 0) {
    return (
      <div className="relative w-full aspect-[21/9] min-h-[320px] rounded-3xl overflow-hidden bg-base-200 border border-base-300 flex flex-col items-center justify-center text-base-content/60 p-8">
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
        <span className="text-sm font-medium tracking-wide uppercase">Architectural Photography Coming Soon</span>
      </div>
    )
  }

  const mainSrc = mediaUrl(currentMedia, 'large') || mediaUrl(currentMedia)

  return (
    <div className="relative w-full flex flex-col gap-3">
      {/* Outer Doppelrand / Bezel container */}
      <div className="relative w-full rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft transition-all">
        <div
          className="relative w-full aspect-[16/9] md:aspect-[21/9] rounded-[calc(1.5rem-0.375rem)] overflow-hidden bg-base-300 group cursor-pointer"
          onClick={() => openLightbox(activeIdx)}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return
            const dx = e.changedTouches[0].clientX - touchX.current
            if (Math.abs(dx) > 40) go(activeIdx + (dx < 0 ? 1 : -1))
            touchX.current = null
          }}
        >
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

          {/* Gradient protection overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/30 pointer-events-none" />

          {/* Badges top left */}
          <div className="absolute top-4 left-4 md:top-6 md:left-6 flex flex-wrap gap-2 z-10">
            {status && (
              <span className="badge badge-neutral px-3.5 py-3 text-xs font-semibold uppercase tracking-wider backdrop-blur-md bg-neutral/80 text-neutral-content border-none shadow-sm">
                {status.replace(/_/g, ' ')}
              </span>
            )}
            {completionStatus && (
              <span className="badge badge-primary px-3.5 py-3 text-xs font-semibold uppercase tracking-wider backdrop-blur-md bg-primary/90 text-primary-content border-none shadow-sm">
                {completionStatus.replace(/_/g, ' ')}
              </span>
            )}
            {featured && (
              <span className="badge badge-warning px-3.5 py-3 text-xs font-semibold uppercase tracking-wider backdrop-blur-md shadow-sm">
                Featured
              </span>
            )}
          </div>

          {/* Image count and View Fullscreen indicator bottom right */}
          <div className="absolute bottom-4 right-4 md:bottom-6 md:right-6 flex items-center gap-2 z-10">
            <span className="badge backdrop-blur-md bg-black/60 text-white font-mono text-xs px-3.5 py-3 border border-white/15 shadow-sm">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mr-1.5 opacity-80 inline"
                aria-hidden="true"
              >
                <rect width="18" height="18" x="3" y="3" rx="2" />
                <path d="m3 9 18 0" />
              </svg>
              {activeIdx + 1} / {count} Photos
            </span>
            <button
              type="button"
              className="btn btn-circle btn-sm backdrop-blur-md bg-black/60 text-white hover:bg-black/80 border-white/15"
              aria-label="Open Fullscreen Gallery"
              onClick={(e) => {
                e.stopPropagation()
                openLightbox(activeIdx)
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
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
                className="absolute left-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm md:btn-md bg-black/40 hover:bg-black/70 text-white border-none backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300"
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
                className="absolute right-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm md:btn-md bg-black/40 hover:bg-black/70 text-white border-none backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300"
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
        </div>
      </div>

      {/* Thumbnail Strip */}
      {count > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none px-1">
          {allMedia.map((m, i) => {
            const thumb = mediaUrl(m, 'thumbnail') || mediaUrl(m, 'card') || mediaUrl(m)
            if (!thumb) return null
            const isActive = i === activeIdx
            return (
              <button
                key={m?.id ?? i}
                type="button"
                onClick={() => setActiveIdx(i)}
                className={`relative flex-shrink-0 w-20 h-14 md:w-24 md:h-16 rounded-xl overflow-hidden transition-all duration-200 ${
                  isActive
                    ? 'ring-2 ring-primary ring-offset-2 scale-[1.02] shadow-sm'
                    : 'opacity-60 hover:opacity-100 ring-1 ring-base-content/10'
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
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between p-4 md:p-8 animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-label="High Resolution Project Gallery"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between text-white/80 z-10">
            <div>
              <h3 className="font-display font-semibold text-lg text-white">{title}</h3>
              {locationName && <p className="text-xs text-white/60">{locationName}</p>}
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-sm text-white/70">
                {lightboxIdx + 1} / {count}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="btn btn-circle btn-sm bg-white/10 hover:bg-white/20 text-white border-none"
                aria-label="Close lightbox"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Center Image */}
          <div className="relative flex-1 w-full my-4 flex items-center justify-center">
            {allMedia[lightboxIdx]?.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={mediaUrl(allMedia[lightboxIdx], 'large') || allMedia[lightboxIdx].url}
                alt={allMedia[lightboxIdx]?.alt || title}
                className="max-h-[82vh] max-w-full object-contain rounded-lg select-none"
              />
            )}

            {count > 1 && (
              <>
                <button
                  type="button"
                  className="absolute left-2 md:left-6 btn btn-circle bg-white/10 hover:bg-white/25 text-white border-none"
                  aria-label="Previous photo"
                  onClick={() => setLightboxIdx((prev) => (prev - 1 + count) % count)}
                >
                  ❮
                </button>
                <button
                  type="button"
                  className="absolute right-2 md:right-6 btn btn-circle bg-white/10 hover:bg-white/25 text-white border-none"
                  aria-label="Next photo"
                  onClick={() => setLightboxIdx((prev) => (prev + 1) % count)}
                >
                  ❯
                </button>
              </>
            )}
          </div>

          {/* Bottom Thumbnails */}
          {count > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto py-2">
              {allMedia.map((m, i) => (
                <button
                  key={m?.id ?? i}
                  type="button"
                  onClick={() => setLightboxIdx(i)}
                  className={`w-14 h-10 rounded-lg overflow-hidden flex-shrink-0 transition-all ${
                    i === lightboxIdx
                      ? 'ring-2 ring-primary scale-105 opacity-100'
                      : 'opacity-40 hover:opacity-80'
                  }`}
                >
                  <img
                    src={mediaUrl(m, 'thumbnail') || m.url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
