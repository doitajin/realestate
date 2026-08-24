'use client'

import type { IconType } from 'react-icons'
import { FaCircle } from 'react-icons/fa6'
import { getIconEntry } from '@/lib/icons/registry'

export interface IconProps {
  name?: string | null
  className?: string
  /** Key of a registry entry to render when `name` is missing/unknown. */
  fallback?: string
  title?: string
  'aria-hidden'?: boolean
}

/**
 * Renders an icon by its registry key (the value stored in `icon` fields).
 * Falls back to a neutral circle when the key is unknown so the UI never
 * breaks on legacy or mistyped values.
 */
export function Icon({ name, className, fallback = 'circle-check', title, ...rest }: IconProps) {
  const entry = getIconEntry(name) ?? getIconEntry(fallback)
  const Component: IconType = entry?.component ?? FaCircle
  return (
    <Component
      className={className}
      title={title}
      aria-hidden={title ? undefined : true}
      {...rest}
    />
  )
}

export default Icon
