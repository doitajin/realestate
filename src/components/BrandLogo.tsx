'use client'

import Image from 'next/image'

/**
 * Brand mark with optional light/dark variants. When both variants resolve to
 * the same image a single <Image> renders (today's behavior). Otherwise both
 * render and CSS (`globals.css` .brand-logo-light/dark) toggles visibility
 * off `html[data-theme]` — no JS, correct on first paint.
 *
 * IMPORTANT: Next.js `Image` requires both width and height for aspect ratio.
 * The actual rendered size is controlled by `className` (e.g. `h-8 w-auto`).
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
  width: number
  height: number
  className?: string
}) {
  const l = light ?? fallback ?? null
  const d = dark ?? fallback ?? null
  if (!l && !d) return null
  if (!l || !d || l === d) {
    return <Image src={(l ?? d) as string} alt={alt} width={width} height={height} className={className} loading="eager" priority suppressHydrationWarning />
  }
  return (
    <>
      <span className="brand-logo-light" suppressHydrationWarning>
        <Image src={l} alt={alt} width={width} height={height} className={className} loading="eager" priority suppressHydrationWarning />
      </span>
      <span className="brand-logo-dark" suppressHydrationWarning>
        <Image src={d} alt={alt} width={width} height={height} className={className} loading="eager" priority suppressHydrationWarning />
      </span>
    </>
  )
}
