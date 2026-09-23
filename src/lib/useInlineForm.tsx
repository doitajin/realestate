import { useCallback, useState } from 'react'
import type { z } from 'zod'

type ErrMap = Record<string, string | undefined>

export interface InlineForm<T extends z.ZodTypeAny> {
  err: (name: string) => string | undefined
  validateAll: (values?: unknown) => { data: z.infer<T>; errors: boolean }
  touch: (name: string, values?: unknown) => void
  /**
   * Pass `values` when validating from a change handler.
   *
   * React has not applied the `setState` at that point, so the `getValues`
   * closure still holds the **previous** keystroke: `revalidate('title')` alone
   * reports an error describing what the user typed *before* this edit — the
   * message lags one character, and a `maxLength` error survives the edit that
   * fixed it. Handing the freshly-computed object in validates what the user
   * actually just typed. Omit it (blur, submit) to read the current render.
   */
  revalidate: (name: string, values?: unknown) => void
  setServerError: (field: string, message: string) => void
}

/** First issue per field wins, keyed by `path[0]`. Pure — holds no hook state. */
const collectIssues = (error: z.ZodError): ErrMap => {
  const next: ErrMap = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '_')
    if (next[key] === undefined) next[key] = issue.message
  }
  return next
}

export type ValidationOutcome<T extends z.ZodTypeAny> =
  | { success: true; data: z.infer<T> }
  | { success: false; data: unknown; errors: ErrMap }

/**
 * Parse `values`, falling back to `getValues()` only when `values` is
 * `undefined`. Pure, and exported because that precedence rule *is* the
 * contract — see the `revalidate` doc comment above. When an explicit value set
 * is supplied the `getValues` closure is never called, so a handler cannot
 * accidentally validate the render it was created in.
 */
export const validateValues = <T extends z.ZodTypeAny>(
  schema: T,
  values: unknown,
  getValues: () => unknown,
): ValidationOutcome<T> => {
  const current = values === undefined ? getValues() : values
  const result = schema.safeParse(current)
  return result.success
    ? { success: true, data: result.data }
    : { success: false, data: current, errors: collectIssues(result.error) }
}

export function useInlineForm<T extends z.ZodTypeAny>(
  schema: T,
  getValues: () => unknown,
): InlineForm<T> {
  const [errors, setErrors] = useState<ErrMap>({})

  const revalidate = useCallback(
    (name: string, values?: unknown) => {
      const outcome = validateValues(schema, values, getValues)
      // Only this field is reported: `err(name)` must not surface a sibling's
      // issue just because the whole object was parsed.
      setErrors((prev) => ({
        ...prev,
        [name]: outcome.success ? undefined : outcome.errors[name],
      }))
    },
    [schema, getValues],
  )

  const touch = useCallback(
    (name: string, values?: unknown) => revalidate(name, values),
    [revalidate],
  )

  const validateAll = useCallback(
    (values?: unknown) => {
      const outcome = validateValues(schema, values, getValues)
      if (!outcome.success) {
        setErrors(outcome.errors)
        return { data: outcome.data as z.infer<T>, errors: true }
      }
      setErrors({})
      return { data: outcome.data, errors: false }
    },
    [schema, getValues],
  )

  const setServerError = useCallback((field: string, message: string) => {
    setErrors((prev) => ({ ...prev, [field]: message }))
  }, [])

  const err = useCallback((name: string) => errors[name], [errors])

  return { err, validateAll, touch, revalidate, setServerError }
}

export function InlineError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <span className="field-error" role="alert">
      {message}
    </span>
  )
}
