import React from 'react'

type Cols = 1 | 2 | 3

interface FormGridProps {
  children: React.ReactNode
  /** Base columns on desktop. Mobile always 1 col; >=sm adds 2 cols; >=xl adds 3rd. */
  cols?: Cols
  className?: string
}

/**
 * Responsive form layout wrapper.
 * - mobile (default): single column
 * - sm (>=640px): 2 columns (when cols >= 2)
 * - xl (>=1280px): 3 columns (when cols === 3)
 * Fields opt into column spans via <FormField span={...} />.
 */
export const FormGrid = ({ children, cols = 2, className = '' }: FormGridProps) => {
  const base = 'grid gap-4'
  const colClass =
    cols === 1
      ? 'grid-cols-1'
      : cols === 3
        ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2'
  return <div className={`${base} ${colClass} ${className}`.trim()}>{children}</div>
}
