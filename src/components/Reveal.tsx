'use client'

import React, { useEffect, useRef, useState } from 'react'

/**
 * Lightweight scroll-reveal wrapper. Fades + lifts + un-blurs content as it
 * enters the viewport, using Tailwind utilities only (no custom CSS). Respects
 * prefers-reduced-motion. GPU friendly — transform + opacity + filter only.
 */
export function Reveal({
  children,
  className = '',
  as: Tag = 'div',
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  as?: keyof React.JSX.IntrinsicElements
  delay?: number
}) {
  const ref = useRef<HTMLElement | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      const raf = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(raf)
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true)
            obs.disconnect()
          }
        })
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const Component = Tag as React.ElementType
  return (
    <Component
      ref={ref as never}
      className={`transition-all duration-700 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] will-change-transform ${
        visible
          ? 'opacity-100 translate-y-0 blur-0'
          : 'opacity-0 translate-y-4 blur-[5px]'
      } motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 motion-reduce:blur-0 ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Component>
  )
}
