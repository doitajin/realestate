import React from 'react'
import { InlineError } from '@/lib/useInlineForm'

interface FormFieldProps {
  label: string
  error?: string
  children: React.ReactNode
  hint?: string
  /** Column span in a FormGrid. 1 = single column (default), 2 = wide, 3 = full width on 3-col grids. */
  span?: 1 | 2 | 3
  /** Force full-width regardless of grid (e.g. long textarea). Overrides span. */
  full?: boolean
}

export const FormField = ({ label, error, children, hint, span = 1, full = false }: FormFieldProps) => {
  const spanClass = full
    ? 'sm:col-span-2 xl:col-span-3'
    : span === 3
      ? 'sm:col-span-2 xl:col-span-3'
      : span === 2
        ? 'sm:col-span-2 xl:col-span-2'
        : ''
  return (
    <div className={`field ${spanClass}`.trim()}>
      <label className="font-semibold text-sm mb-1 block">{label}</label>
      {children}
      {hint && <span className="hint text-xs mt-1 block text-muted">{hint}</span>}
      {error && <InlineError message={error} />}
    </div>
  )
}
