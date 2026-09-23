import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { validateValues } from '@/lib/useInlineForm'

/**
 * `useInlineForm.revalidate` runs **inside a change handler** — before React has
 * applied the `setState` that handler just queued — so its `getValues` closure
 * still returns the *previous* keystroke. Validating that is the "error lags one
 * character" bug: the message describes what the user typed before this edit,
 * and a `maxLength` error survives the edit that fixed it.
 *
 * `validateValues` is that decision point, extracted so it can be pinned without
 * a DOM (jsdom cannot load in this environment — `undici` is absent). Nothing
 * else covers it: the failure mode is a wrong *message*, not a crash, so the
 * type, lint and build gates all stay green either way.
 */

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(5, 'Too long'),
})

/** The stale render closure: what the user had typed *before* the current edit. */
const staleRender = () => ({ title: 'abcdef' })

describe('validateValues', () => {
  it('uses an explicit value set instead of the render closure', () => {
    const outcome = validateValues(schema, { title: 'abcde' }, staleRender)

    expect(outcome.success).toBe(true)
    expect(outcome.success && outcome.data).toEqual({ title: 'abcde' })
  })

  it('never consults the closure when an explicit value set is given', () => {
    const getValues = vi.fn(staleRender)

    validateValues(schema, { title: 'abcde' }, getValues)

    expect(getValues).not.toHaveBeenCalled()
  })

  it('falls back to the closure when values are omitted', () => {
    const outcome = validateValues(schema, undefined, staleRender)

    expect(outcome.success).toBe(false)
    expect(outcome.success === false && outcome.errors.title).toBe('Too long')
  })

  it('maps issues to fields by the first path segment', () => {
    const outcome = validateValues(schema, { title: '' }, staleRender)

    expect(outcome.success === false && outcome.errors).toEqual({
      title: 'Title is required',
    })
  })

  it('returns the submitted values alongside the errors, so a caller can echo them', () => {
    const submitted = { title: 'abcdef' }
    const outcome = validateValues(schema, submitted, staleRender)

    expect(outcome.success === false && outcome.data).toEqual(submitted)
  })

  it('returns the parsed (not raw) data on success', () => {
    const outcome = validateValues(schema, { title: '  ok  ' }, staleRender)

    expect(outcome.success && outcome.data).toEqual({ title: 'ok' })
  })

  it('keeps only the first issue per field', () => {
    const twoIssues = z.object({
      title: z
        .string()
        .refine(() => false, 'first')
        .refine(() => false, 'second'),
    })

    const outcome = validateValues(twoIssues, { title: 'x' }, staleRender)

    expect(outcome.success === false && outcome.errors).toEqual({ title: 'first' })
  })
})
