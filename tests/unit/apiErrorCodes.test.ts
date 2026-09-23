import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { API_ERRORS } from '@/lib/apiErrors'

/**
 * Two Arabic gaps hide behind the same assumption — "the default is English":
 *
 *  1. A route returning user-facing **prose**. The app's error convention is
 *     `setError(data.error ?? t('errorBody'))`, so a server-rendered English
 *     sentence *wins* over the localised fallback and is rendered verbatim on
 *     `/ar`. The client is the only place that knows the locale, so it must be
 *     the only place that produces copy — hence codes, not sentences.
 *  2. A route hardcoding `preferredLanguage: 'en'`, which decides the language of
 *     every email and notification the account will ever receive.
 *
 * Neither is visible to any other gate: nothing throws, the page just renders
 * English on `/ar`. These assertions are the missing gate for the two register
 * routes. The ~28 other client sites that still render `data.error` directly are
 * not covered — they need their routes migrated first (see `src/lib/apiErrors.ts`).
 */

const ROOT = process.cwd()
const ROUTES = [
  'src/app/api/register/route.ts',
  'src/app/api/agent-applications/register/route.ts',
]

const read = (p: string) => fs.readFileSync(path.join(ROOT, p), 'utf8')

describe('API_ERRORS', () => {
  it('is a non-empty set of distinct, machine-readable codes', () => {
    const codes = Object.values(API_ERRORS)

    expect(codes.length).toBeGreaterThan(0)
    expect(new Set(codes).size).toBe(codes.length)
    for (const code of codes) expect(code).toMatch(/^[a-z][A-Za-z]*$/)
  })
})

describe.each(ROUTES)('%s', (route) => {
  it('returns machine-readable codes, never user-facing prose', () => {
    const src = read(route)

    expect(src).toMatch(/API_ERRORS/)
    // An inline English sentence in a response body is the leak this guards.
    expect(src).not.toMatch(/\berror:\s*['"`][A-Z]/)
    expect(src).not.toMatch(/\bmessage:\s*['"`][A-Z]/)
  })

  it('derives preferredLanguage from the request locale, not a hardcoded en', () => {
    const src = read(route)

    expect(src).toMatch(/preferredLanguage:\s*(?:body\?\.)?locale\s*===\s*'ar'/)
    expect(src).not.toMatch(/preferredLanguage:\s*'en'/)
  })
})
