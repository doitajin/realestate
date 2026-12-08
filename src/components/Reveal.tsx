'use client'

import React from 'react'

/**
 * Lightweight section wrapper that renders content immediately at full
 * visibility (zero-latency content availability) so below-the-fold sections
 * are never trapped at opacity-0 in iframes or tall viewports.
 */
export function Reveal({
  children,
  className = '',
  as: Tag = 'div',
  delay: _delay = 0,
}: {
  children: React.ReactNode
  className?: string
  as?: keyof React.JSX.IntrinsicElements
  delay?: number
}) {
  const Component = Tag as React.ElementType
  return <Component className={className}>{children}</Component>
}
