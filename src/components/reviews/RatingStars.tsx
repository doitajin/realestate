'use client'

import { useId } from 'react'
import { useLocale } from 'next-intl'

const GOLD = '#c6a664'

function Star({ fill }: { fill: number }) {
  // fill: 0 → 1. Stable per-instance id (no Math.random in render).
  const id = `star-${useId().replace(/:/g, '')}`
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={id}>
          <stop offset={`${Math.max(0, Math.min(1, fill)) * 100}%`} stopColor={GOLD} />
          <stop offset={`${Math.max(0, Math.min(1, fill)) * 100}%`} stopColor="#dcdcdc" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.5l2.95 5.98 6.6.96-4.78 4.65 1.13 6.57L12 17.55l-5.9 3.11 1.13-6.57L2.45 9.44l6.6-.96z"
        fill={`url(#${id})`}
      />
    </svg>
  )
}

/**
 * Read-only star row. Supports fractional averages (e.g. 4.3).
 * In Arabic the row flips so the fill reads right-to-left.
 */
export function RatingStars({
  value,
  size = 16,
  className = '',
}: {
  value: number
  size?: number
  className?: string
}) {
  const locale = useLocale()
  const rtl = locale === 'ar'
  const score = Number.isFinite(value) ? Math.max(0, Math.min(5, value)) : 0

  return (
    <span
      className={`inline-flex items-center gap-0.5 ${rtl ? 'flex-row-reverse' : ''} ${className}`}
      style={{ fontSize: size }}
      role="img"
      aria-label={`${score.toFixed(1)} / 5`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} style={{ display: 'inline-flex', transform: `scale(${size / 16})` }}>
          <Star fill={Math.max(0, Math.min(1, score - i + 1))} />
        </span>
      ))}
    </span>
  )
}

/** Interactive 1–5 picker used inside the review form. */
export function StarRatingInput({
  name,
  value,
  onChange,
  labels,
}: {
  name: string
  value: number
  onChange: (next: number) => void
  labels?: string
}) {
  const locale = useLocale()
  const rtl = locale === 'ar'

  return (
    <div className="flex items-center gap-2">
      <span
        className={`inline-flex ${rtl ? 'flex-row-reverse' : ''}`}
        role="radiogroup"
        aria-label={labels ?? name}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={`${i}`}
            onClick={() => onChange(i)}
            className="p-0.5 transition-transform hover:scale-110"
          >
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path
                d="M12 2.5l2.95 5.98 6.6.96-4.78 4.65 1.13 6.57L12 17.55l-5.9 3.11 1.13-6.57L2.45 9.44l6.6-.96z"
                fill={value >= i ? GOLD : '#dcdcdc'}
              />
            </svg>
          </button>
        ))}
      </span>
      {value > 0 && <span className="text-xs font-semibold text-base-content/60">{value}/5</span>}
    </div>
  )
}
