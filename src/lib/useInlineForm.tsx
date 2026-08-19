'use client'

import { useCallback, useState } from 'react'
import { z } from 'zod'
import { parseForm, fieldError, type FieldError } from './validation'

/**
 * Shared client form state: live (on-blur) Zod validation + inline rendering
 * of both client and server errors. Always validates against the full current
 * values object (passed via getValues), so partial per-field updates never
 * trigger false errors on sibling fields. Server errors map to a field when
 * the API returns { field, error }; use field '_' for a form-level message.
 */
export function useInlineForm<T>(
  schema: z.ZodType<T>,
  getValues: () => unknown,
) {
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [submitted, setSubmitted] = useState(false)

  const validateAll = useCallback((): ReturnType<typeof parseForm<T>> => {
    const parsed = parseForm(schema, getValues())
    setErrors(parsed.errors)
    setSubmitted(true)
    return parsed
  }, [schema, getValues])

  const touch = useCallback((name: string) => {
    setTouched((t) => ({ ...t, [name]: true }))
  }, [])

  const clearField = useCallback((name: string) => {
    setErrors((prev) => ((prev ?? []).filter((e) => e.field !== name).length
      ? (prev ?? []).filter((e) => e.field !== name)
      : null))
  }, [])

  const revalidate = useCallback(
    (name: string) => {
      // Only re-validate a touched field (so it clears live once corrected
      // without flashing on the very first keystrokes).
      if (!touched[name]) return
      const parsed = parseForm(schema, getValues())
      setErrors((prev) => {
        const others = (prev ?? []).filter((e) => e.field !== name)
        if (!parsed.errors) return others.length ? others : null
        return [...others, ...parsed.errors.filter((e) => e.field === name)]
      })
    },
    [schema, getValues, touched],
  )

  const reset = useCallback(() => {
    setErrors(null)
    setTouched({})
    setSubmitted(false)
  }, [])

  const setServerError = useCallback((field: string, message: string) => {
    setErrors((prev) => [...(prev ?? []).filter((e) => e.field !== field), { field, message }])
  }, [])

  const err = useCallback(
    (name: string): string => {
      if (!touched[name] && !submitted) return ''
      return fieldError(errors, name)
    },
    [touched, submitted, errors],
  )

  return {
    errors,
    setErrors,
    touched,
    submitted,
    validateAll,
    touch,
    clearField,
    revalidate,
    reset,
    setServerError,
    err,
  }
}

/** Inline field-level error message. Renders nothing when empty. */
export function InlineError({ message }: { message: string }) {
  if (!message) return null
  return (
    <span className="text-error text-xs mt-1 block" role="alert">
      {message}
    </span>
  )
}
