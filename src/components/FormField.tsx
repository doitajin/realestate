import React from 'react'
import { InlineError } from '@/lib/useInlineForm'

interface FormFieldProps {
  label: string
  error?: string
  children: React.ReactNode
  hint?: string
}

export const FormField = ({ label, error, children, hint }: FormFieldProps) => {
  return (
    <div className="field">
      <label className="font-semibold text-sm mb-1 block">{label}</label>
      {children}
      {hint && <span className="hint text-xs mt-1 block text-muted">{hint}</span>}
      {error && <InlineError message={error} />}
    </div>
  )
}
