'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { mediaUrl } from '@/lib/mediaUrl'

export function PropertyGallery({ media, title }: { media: any[]; title: string }) {
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'ArrowRight') setIdx((i) => (i + 1) % media.length)
      if (e.key === 'ArrowLeft') setIdx((i) => (i - 1 + media.length) % media.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, media.length])

  if (!media || media.length === 0) return <div className="gallery-placeholder">No images</div>

  const openLightbox = (i: number) => {
    setIdx(i)
    setOpen(true)
  }

  const mainSrc = mediaUrl(media[0], 'large')
  const lightboxSrc = mediaUrl(media[idx], 'large')

  return (
    <>
      <div className="gallery">
        <div className="gallery-main-wrap" onClick={() => openLightbox(0)}>
          {mainSrc ? (
            <Image
              src={mainSrc}
              alt={media[0]?.alt ?? title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 65vw"
              className="gallery-main-img"
            />
          ) : (
            <div className="gallery-placeholder">No image</div>
          )}
        </div>

        <div className="gallery-thumbs">
          {media.slice(1, 5).map((m: any, i: number) => {
            const thumb = mediaUrl(m, 'large') || mediaUrl(m, 'thumbnail')
            if (!thumb) return null
            return (
              <div key={m?.id ?? i} className="gallery-thumb-wrap" onClick={() => openLightbox(i + 1)}>
                <Image
                  src={thumb}
                  alt={m?.alt ?? title}
                  fill
                  sizes="(max-width: 768px) 50vw, 20vw"
                  className="gallery-thumb-img"
                />
              </div>
            )
          })}
        </div>

        <button
          type="button"
          className="gallery-view-all-btn"
          onClick={() => openLightbox(0)}
          aria-label="View all photos"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
          </svg>
          View all {media.length} photos
        </button>
      </div>

      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image preview" onClick={() => setOpen(false)}>
          <button className="lightbox-close" aria-label="Close preview" onClick={() => setOpen(false)}>
            ✕
          </button>
          
          <div className="lightbox-nav" onClick={(e) => e.stopPropagation()}>
            <button
              className="lightbox-btn prev"
              onClick={() => setIdx((i) => (i - 1 + media.length) % media.length)}
              aria-label="Previous photo"
            >
              ‹
            </button>
            <div className="lightbox-img-wrap">
              {lightboxSrc && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={lightboxSrc} alt={media[idx]?.alt ?? title} />
              )}
              <div className="lightbox-counter">
                {idx + 1} / {media.length}
              </div>
            </div>
            <button
              className="lightbox-btn next"
              onClick={() => setIdx((i) => (i + 1) % media.length)}
              aria-label="Next photo"
            >
              ›
            </button>
          </div>
        </div>
      )}
    </>
  )
}
