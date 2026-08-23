'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import { mediaUrl } from '@/lib/mediaUrl'

function PropertyPlaceholder({ title }: { title: string }) {
  return (
    <div className="gallery-placeholder" role="img" aria-label={`No image available for ${title}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
      </svg>
      <span>Image coming soon</span>
    </div>
  )
}

export function PropertyGallery({ media, title }: { media: any[]; title: string }) {
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(0)
  const [direction, setDirection] = useState(0)
  const touchX = useRef<number | null>(null)

  const count = Array.isArray(media) ? media.length : 0
  const safeIdx = count > 0 ? Math.min(idx, count - 1) : 0

  const go = useCallback(
    (next: number) => {
      if (count < 2) return
      const wrapped = (next + count) % count
      setDirection(next > safeIdx ? 1 : -1)
      setIdx(wrapped)
    },
    [count, safeIdx],
  )

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'ArrowRight') go(safeIdx + 1)
      if (e.key === 'ArrowLeft') go(safeIdx - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, go, safeIdx])

  // Empty state
  if (count === 0) {
    return (
      <div className="gallery gallery-single" style={{ marginBottom: '1.75rem' }}>
        <PropertyPlaceholder title={title} />
      </div>
    )
  }

  const mainSrc = mediaUrl(media[safeIdx], 'large')
  const lightboxSrc = mediaUrl(media[safeIdx], 'large')

  const openLightbox = (i: number) => {
    setIdx(i)
    setDirection(0)
    setOpen(true)
  }

  // Single image state
  if (count === 1) {
    return (
      <div className="gallery gallery-single" style={{ marginBottom: '1.75rem' }}>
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
            <PropertyPlaceholder title={title} />
          )}
        </div>
        <Lightbox open={open} src={lightboxSrc} title={media[0]?.alt ?? title} onClose={() => setOpen(false)} />
      </div>
    )
  }

  // Carousel state (2+)
  return (
    <div className="gallery gallery-carousel" style={{ marginBottom: '1.75rem' }}>
      <div
        className="gallery-main-wrap"
        onClick={() => openLightbox(safeIdx)}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          if (Math.abs(dx) > 40) go(safeIdx + (dx < 0 ? 1 : -1))
          touchX.current = null
        }}
      >
        {mainSrc ? (
          <Image
            key={safeIdx}
            src={mainSrc}
            alt={media[safeIdx]?.alt ?? title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 65vw"
            className="gallery-main-img"
            style={{
              transform: direction !== 0 ? `translateX(${direction * 6}%)` : undefined,
              transition: 'transform 280ms ease',
            }}
          />
        ) : (
          <PropertyPlaceholder title={title} />
        )}

        <button
          type="button"
          className="carousel-arrow prev"
          aria-label="Previous photo"
          onClick={(e) => {
            e.stopPropagation()
            go(safeIdx - 1)
          }}
        >
          ‹
        </button>
        <button
          type="button"
          className="carousel-arrow next"
          aria-label="Next photo"
          onClick={(e) => {
            e.stopPropagation()
            go(safeIdx + 1)
          }}
        >
          ›
        </button>

        <div className="carousel-counter" onClick={(e) => e.stopPropagation()}>
          {safeIdx + 1} / {count}
        </div>

        <div className="carousel-dots" onClick={(e) => e.stopPropagation()}>
          {media.map((m: any, i: number) => (
            <button
              key={m?.id ?? i}
              type="button"
              className={`carousel-dot ${i === safeIdx ? 'active' : ''}`}
              aria-label={`Go to photo ${i + 1}`}
              onClick={() => {
                setDirection(i > safeIdx ? 1 : -1)
                setIdx(i)
              }}
            />
          ))}
        </div>
      </div>

      <div className="gallery-thumb-strip">
        {media.map((m: any, i: number) => {
          const thumb = mediaUrl(m, 'large') || mediaUrl(m, 'thumbnail')
          if (!thumb) return null
          return (
            <div
              key={m?.id ?? i}
              className={`gallery-thumb-wrap ${i === safeIdx ? 'active' : ''}`}
              onClick={() => {
                setDirection(i > safeIdx ? 1 : -1)
                setIdx(i)
              }}
            >
              <Image src={thumb} alt={m?.alt ?? title} fill sizes="120px" className="gallery-thumb-img" />
            </div>
          )
        })}
      </div>

      <Lightbox open={open} src={lightboxSrc} title={media[safeIdx]?.alt ?? title} onClose={() => setOpen(false)} />
    </div>
  )
}

function Lightbox({
  open,
  src,
  title,
  onClose,
}: {
  open: boolean
  src?: string
  title: string
  onClose: () => void
}) {
  if (!open) return null
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image preview" onClick={onClose}>
      <button className="lightbox-close" aria-label="Close preview" onClick={onClose}>
        ✕
      </button>
      <div className="lightbox-img-wrap">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={title} />
        )}
      </div>
    </div>
  )
}
