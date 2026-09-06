'use client'

import Image from 'next/image'

/**
 * Brand mark with optional light/dark variants. When both variants resolve to
 * the same image a single <Image> renders (today's behavior). Otherwise both
 * render and CSS (`globals.css` .brand-logo-light/dark) toggles visibility
 * off `html[data-theme]` — no JS, correct on first paint.
 *
 * IMPORTANT: To preserve aspect ratio, only ONE of width/height should be
 * treated as the "master" dimension. The other dimension is left to auto.
 * The className should include `width: auto` or `height: auto` accordingly.
 */
export function BrandLogo({
  light,
  dark,
  fallback,
  alt,
  width,
  height,
  className = 'h-8 w-auto object-contain',
}: {
  light?: string | null
  dark?: string | null
  fallback?: string | null
  alt: string
  width?: number
  height?: number
  className?: string
}) {
  const l = light ?? fallback ?? null
  const d = dark ?? fallback ?? null
  if (!l && !d) return null

  const imageProps = {
    src: (l ?? d) as string,
    alt,
    className,
    priority: true,
  } as const

  if (typeof height === 'number') {
    ;(imageProps as any).height = height
  } else if (typeof width === 'number') {
    ;(imageProps as any).width = width
  }

  if (!l || !d || l === d) {
    return <Image {...(imageProps as any)} />
  }
  return (
    <>
      <span className="brand-logo-light">
        <Image {...(imageProps as any)} />
      </span>
      <span className="brand-logo-dark">
        <Image {...(imageProps as any)} />
      </span>
    </>
  )
}
