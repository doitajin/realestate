import { useCallback, useState } from 'react'
import type { z } from 'zod'

type ErrMap = Record<string, string | undefined>

export interface InlineForm<T extends z.ZodTypeAny> {
  err: (name: string) => string | undefined
  validateAll: () => { data: z.infer<T>; errors: boolean }
  touch: (name: string) => void
  revalidate: (name: string) => void
  setServerError: (field: string, message: string) => void
}

export function useInlineForm<T extends z.ZodTypeAny>(
  schema: T,
  getValues: () => unknown,
): InlineForm<T> {
  const [errors, setErrors] = useState<ErrMap>({})

  const revalidate = useCallback(
    (name: string) => {
      const result = schema.safeParse(getValues())
      if (!result.success) {
        const next: ErrMap = {}
        for (const issue of result.error.issues) {
          const key = String(issue.path[0] ?? '_')
          if (next[key] === undefined) next[key] = issue.message
        }
        setErrors((prev) => ({ ...prev, [name]: next[name] }))
      } else {
        setErrors((prev) => ({ ...prev, [name]: undefined }))
      }
    },
    [schema, getValues],
  )

  const touch = useCallback((name: string) => revalidate(name), [revalidate])

  const validateAll = useCallback(() => {
    const result = schema.safeParse(getValues())
    if (!result.success) {
      const next: ErrMap = {}
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? '_')
        if (next[key] === undefined) next[key] = issue.message
      }
      setErrors(next)
      return { data: getValues() as z.infer<T>, errors: true }
    }
    setErrors({})
    return { data: result.data, errors: false }
  }, [schema, getValues])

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
