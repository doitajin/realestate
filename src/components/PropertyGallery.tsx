'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { mediaUrl } from '@/lib/mediaUrl'

export function PropertyGallery({ media, title }: { media: any[]; title: string }) {
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    if (open) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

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
        {mainSrc ? (
          <Image
            src={mainSrc}
            alt={media[0]?.alt ?? title}
            fill
            sizes="(max-width: 768px) 100vw, 2fr"
            className="gallery-main-img"
            onClick={() => openLightbox(0)}
            style={{ cursor: 'zoom-in' }}
          />
        ) : (
          <div className="gallery-placeholder">No image</div>
        )}
        <div className="gallery-thumbs">
          {media.slice(1, 5).map((m: any, i: number) => {
            const thumb = mediaUrl(m, 'thumbnail')
            if (!thumb) return null
            return (
              <Image
                key={m?.id ?? i}
                src={thumb}
                alt={m?.alt ?? title}
                fill
                sizes="(max-width: 768px) 50vw, 1fr"
                className="gallery-thumb-img"
                onClick={() => openLightbox(i + 1)}
                style={{ cursor: 'zoom-in' }}
              />
            )
          })}
        </div>
      </div>

      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image preview" onClick={() => setOpen(false)}>
          <button className="lightbox-close" aria-label="Close preview" onClick={() => setOpen(false)}>
            ×
          </button>
          {lightboxSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={lightboxSrc} alt={media[idx]?.alt ?? title} />
          )}
        </div>
      )}
    </>
  )
}
