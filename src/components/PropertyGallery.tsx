'use client'

import { useState, useEffect } from 'react'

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

  return (
    <>
      <div className="gallery">
        <img
          src={media[0]?.url}
          alt={media[0]?.alt ?? title}
          className="gallery-main"
          onClick={() => openLightbox(0)}
          style={{ cursor: 'zoom-in' }}
        />
        <div className="gallery-thumbs">
          {media.slice(1, 5).map((m: any, i: number) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={m?.id ?? i}
              src={m?.url}
              alt={m?.alt ?? title}
              onClick={() => openLightbox(i + 1)}
              style={{ cursor: 'zoom-in' }}
            />
          ))}
        </div>
      </div>

      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image preview" onClick={() => setOpen(false)}>
          <button className="lightbox-close" aria-label="Close preview" onClick={() => setOpen(false)}>
            ×
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={media[idx]?.url} alt={media[idx]?.alt ?? title} />
        </div>
      )}
    </>
  )
}
