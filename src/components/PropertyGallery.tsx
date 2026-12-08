'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { ChevronLeft, ChevronRight, ImageOff, Images, X } from 'lucide-react'
import { mediaUrl } from '@/lib/mediaUrl'

function PropertyPlaceholder({ title }: { title: string }) {
  const t = useTranslations('properties')
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-2 bg-base-200 text-base-content/50"
      role="img"
      aria-label={`No image available for ${title}`}
    >
      <ImageOff className="h-10 w-10 stroke-[1.5]" aria-hidden="true" />
      <span className="text-sm font-medium">{t('noImageTitle')}</span>
      <span className="max-w-[220px] text-center text-xs">{t('noImageDesc')}</span>
    </div>
  )
}

export function PropertyGallery({ media, title }: { media: any[]; title: string }) {
  const t = useTranslations('properties')
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(0)
  const touchX = useRef<number | null>(null)

  const items = Array.isArray(media) ? media : []
  const count = items.length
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

  const openLightbox = (i: number) => {
    setIdx(i)
    setOpen(true)
  }

  if (count === 0) {
    return (
      <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-base-200">
        <PropertyPlaceholder title={title} />
      </div>
    )
  }

  const mainSrc = mediaUrl(items[safeIdx], 'large')

  const renderTile = (item: any, itemIdx: number, sizes: string, priority = false) => {
    const src = mediaUrl(item, 'large') || mediaUrl(item, 'thumbnail')
    if (!src) return <PropertyPlaceholder title={title} />
    return (
      <Image
        src={src}
        alt={item?.alt ?? title}
        fill
        priority={priority}
        referrerPolicy="no-referrer"
        sizes={sizes}
        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Desktop adaptive bento grid (2+ photos) */}
      {count >= 2 && (
        <div className="relative hidden overflow-hidden rounded-2xl border border-base-200 bg-base-200 md:block">
          {count === 2 ? (
            <div className="grid h-[420px] grid-cols-2 gap-1.5 lg:h-[460px]">
              {items.slice(0, 2).map((item, i) => (
                <button
                  key={item?.id ?? i}
                  type="button"
                  onClick={() => openLightbox(i)}
                  className="group relative h-full w-full overflow-hidden bg-base-200 text-left focus:outline-none"
                >
                  {renderTile(item, i, '50vw', i === 0)}
                </button>
              ))}
            </div>
          ) : count === 3 ? (
            <div className="grid h-[420px] grid-cols-4 grid-rows-2 gap-1.5 lg:h-[460px]">
              <button
                type="button"
                onClick={() => openLightbox(0)}
                className="group relative col-span-3 row-span-2 h-full w-full overflow-hidden bg-base-200 focus:outline-none"
              >
                {renderTile(items[0], 0, '60vw', true)}
              </button>
              {items.slice(1, 3).map((item, i) => (
                <button
                  key={item?.id ?? i + 1}
                  type="button"
                  onClick={() => openLightbox(i + 1)}
                  className="group relative col-span-1 row-span-1 h-full w-full overflow-hidden bg-base-200 focus:outline-none"
                >
                  {renderTile(item, i + 1, '25vw')}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid h-[420px] grid-cols-4 grid-rows-2 gap-1.5 lg:h-[460px]">
              <button
                type="button"
                onClick={() => openLightbox(0)}
                className="group relative col-span-2 row-span-2 h-full w-full overflow-hidden bg-base-200 focus:outline-none"
              >
                {renderTile(items[0], 0, '50vw', true)}
              </button>
              {items.slice(1, 5).map((item, offset) => {
                const i = offset + 1
                const spanClass = count === 4 && offset === 0 ? 'col-span-2' : 'col-span-1'
                return (
                  <button
                    key={item?.id ?? i}
                    type="button"
                    onClick={() => openLightbox(i)}
                    className={`group relative ${spanClass} row-span-1 h-full w-full overflow-hidden bg-base-200 focus:outline-none`}
                  >
                    {renderTile(item, i, '25vw')}
                  </button>
                )
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => openLightbox(0)}
            className="btn btn-sm absolute bottom-3 end-3 gap-1.5 rounded-xl border border-base-300 bg-base-100/95 text-xs font-semibold text-base-content shadow-sm backdrop-blur hover:bg-base-100"
          >
            <Images className="h-4 w-4 text-primary" />
            <span>{t('viewAllPhotos', { count })}</span>
          </button>
        </div>
      )}

      {/* Mobile view (and Desktop single-photo fallback) */}
      <div className={count >= 2 ? 'md:hidden' : ''}>
        <div
          className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-2xl bg-base-200"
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
              alt={items[safeIdx]?.alt ?? title}
              fill
              priority
              referrerPolicy="no-referrer"
              sizes="(max-width: 768px) 100vw, 75vw"
              className="object-cover"
            />
          ) : (
            <PropertyPlaceholder title={title} />
          )}

          {count > 1 && (
            <>
              <button
                type="button"
                className="btn btn-circle btn-ghost btn-sm absolute start-3 top-1/2 -translate-y-1/2 bg-base-100/80 backdrop-blur hover:bg-base-100"
                aria-label={t('previousPhoto')}
                onClick={(e) => {
                  e.stopPropagation()
                  go(safeIdx - 1)
                }}
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                className="btn btn-circle btn-ghost btn-sm absolute end-3 top-1/2 -translate-y-1/2 bg-base-100/80 backdrop-blur hover:bg-base-100"
                aria-label={t('nextPhoto')}
                onClick={(e) => {
                  e.stopPropagation()
                  go(safeIdx + 1)
                }}
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
              <span className="badge badge-neutral absolute end-3 top-3 shadow-sm tabular-nums">
                {safeIdx + 1} / {count}
              </span>
            </>
          )}
        </div>

        {count > 1 && (
          <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
            {items.map((m: any, i: number) => {
              const thumb = mediaUrl(m, 'large') || mediaUrl(m, 'thumbnail')
              if (!thumb) return null
              return (
                <button
                  key={m?.id ?? i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`${i + 1}`}
                  className={`relative h-16 w-24 flex-shrink-0 overflow-hidden rounded-xl transition-all ${
                    i === safeIdx ? 'ring-2 ring-primary' : 'ring-1 ring-base-300 opacity-80 hover:opacity-100'
                  }`}
                >
                  <Image
                    src={thumb}
                    alt={m?.alt ?? title}
                    fill
                    referrerPolicy="no-referrer"
                    sizes="96px"
                    className="object-cover"
                  />
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Fullscreen keyboard-navigable lightbox */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[130] flex flex-col bg-black/95 text-white"
        >
          <div className="flex items-center justify-between px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 text-sm font-semibold tabular-nums">
              <span>
                {safeIdx + 1} / {count}
              </span>
              <span className="hidden truncate text-xs font-normal text-white/70 sm:inline">{title}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('closeGallery')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-4 sm:px-14">
            {count > 1 && (
              <button
                type="button"
                onClick={() => go(safeIdx - 1)}
                aria-label={t('previousPhoto')}
                className="absolute start-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"
              >
                <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
              </button>
            )}

            <div className="relative h-full max-h-[72vh] w-full max-w-5xl">
              {mainSrc && (
                <Image
                  key={safeIdx}
                  src={mainSrc}
                  alt={items[safeIdx]?.alt ?? title}
                  fill
                  referrerPolicy="no-referrer"
                  sizes="100vw"
                  className="object-contain"
                />
              )}
            </div>

            {count > 1 && (
              <button
                type="button"
                onClick={() => go(safeIdx + 1)}
                aria-label={t('nextPhoto')}
                className="absolute end-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"
              >
                <ChevronRight className="h-6 w-6 rtl:rotate-180" />
              </button>
            )}
          </div>

          {count > 1 && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto px-4 py-3">
              {items.map((m: any, i: number) => {
                const thumb = mediaUrl(m, 'thumbnail') || mediaUrl(m, 'large')
                if (!thumb) return null
                return (
                  <button
                    key={m?.id ?? i}
                    type="button"
                    onClick={() => setIdx(i)}
                    aria-label={`${i + 1}`}
                    className={`relative h-12 w-16 flex-shrink-0 overflow-hidden rounded-lg transition-all ${
                      i === safeIdx ? 'ring-2 ring-white opacity-100' : 'opacity-50 hover:opacity-85'
                    }`}
                  >
                    <Image
                      src={thumb}
                      alt={m?.alt ?? title}
                      fill
                      referrerPolicy="no-referrer"
                      sizes="64px"
                      className="object-cover"
                    />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
