'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { mediaUrl } from '@/lib/mediaUrl'

function PropertyPlaceholder({ title }: { title: string }) {
  const t = useTranslations('properties')
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-2 text-base-content/50"
      role="img"
      aria-label={`No image available for ${title}`}
    >
      <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
      </svg>
      <span className="text-sm font-medium">{t('noImageTitle')}</span>
      <span className="text-xs text-center max-w-[200px]">{t('noImageDesc')}</span>
    </div>
  )
}

export function PropertyGallery({ media, title }: { media: any[]; title: string }) {
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(0)
  const touchX = useRef<number | null>(null)

  const count = Array.isArray(media) ? media.length : 0
  const safeIdx = count > 0 ? Math.min(idx, count - 1) : 0

  const go = useCallback(
    (next: number) => {
      if (count < 2) return
      setIdx((next + count) % count)
    },
    [count],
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

  const mainSrc = mediaUrl(media[safeIdx], 'large')

  const openLightbox = (i: number) => {
    setIdx(i)
    setOpen(true)
  }

  // Empty state
  if (count === 0) {
    return (
      <div className="aspect-[16/10] w-full overflow-hidden rounded-box bg-base-200">
        <PropertyPlaceholder title={title} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        className="relative aspect-[16/10] w-full overflow-hidden rounded-box bg-base-200"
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
            className="object-cover"
          />
        ) : (
          <PropertyPlaceholder title={title} />
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              className="btn btn-circle btn-ghost btn-sm absolute left-3 top-1/2 -translate-y-1/2 bg-base-100/70 backdrop-blur hover:bg-base-100"
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation()
                go(safeIdx - 1)
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <button
              type="button"
              className="btn btn-circle btn-ghost btn-sm absolute right-3 top-1/2 -translate-y-1/2 bg-base-100/70 backdrop-blur hover:bg-base-100"
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation()
                go(safeIdx + 1)
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>
            <span className="badge badge-neutral absolute right-3 top-3 shadow-sm">
              {safeIdx + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {media.map((m: any, i: number) => {
            const thumb = mediaUrl(m, 'large') || mediaUrl(m, 'thumbnail')
            if (!thumb) return null
            return (
              <button
                key={m?.id ?? i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to photo ${i + 1}`}
                className={`relative h-16 w-24 flex-shrink-0 overflow-hidden rounded-box transition-all ${
                  i === safeIdx ? 'ring-2 ring-primary' : 'ring-1 ring-base-300 opacity-80 hover:opacity-100'
                }`}
              >
                <Image src={thumb} alt={m?.alt ?? title} fill sizes="96px" className="object-cover" />
              </button>
            )
          })}
        </div>
      )}

      <dialog className={`modal ${open ? 'modal-open' : ''}`} aria-label="Image preview">
        <div className="modal-box max-w-4xl bg-base-100 p-2">
          <button
            type="button"
            className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2"
            onClick={() => setOpen(false)}
            aria-label="Close preview"
          >
            ✕
          </button>
          {mainSrc && (
            <Image
              src={mainSrc}
              alt={media[safeIdx]?.alt ?? title}
              width={1600}
              height={1200}
              className="w-full h-auto rounded-box object-contain"
            />
          )}
        </div>
        <form method="dialog" className="modal-backdrop" onClick={() => setOpen(false)}>
          <button type="button">close</button>
        </form>
      </dialog>
    </div>
  )
}
