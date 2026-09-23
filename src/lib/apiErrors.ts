/**
 * Machine-readable API error codes.
 *
 * ## Why the API must not return prose
 *
 * The convention across this app is `setError(data.error ?? t('errorBody'))` —
 * the server's string is preferred, and the localised message is only the
 * fallback. A server-rendered English sentence is therefore the one string a
 * client *cannot* translate, and it wins: an Arabic form on `/ar` shows English
 * text. Returning a code instead makes the client the only place copy is
 * produced, so the message always follows the UI locale.
 *
 * ## Usage
 *
 * Emit: `NextResponse.json({ field: 'email', code: API_ERRORS.emailTaken }, { status: 409 })`
 * Match: `if (data.code === API_ERRORS.emailTaken) …`
 *
 * `field` stays for field-level display; it is a schema path, not copy.
 *
 * ## Not yet migrated
 *
 * ~28 client sites still render `data.error` directly (agent forms, the MFA
 * screen, profile/preferences, reviews, saved searches, viewings). Each needs
 * its route moved onto these codes before the English prose can go away.
 */
export const API_ERRORS = {
  /** The request body was not JSON. */
  invalidBody: 'invalidBody',
  /** A field failed the route's schema. Drift-only: the client pre-validates. */
  invalidInput: 'invalidInput',
  /** Oman PDPL: no account is created without explicit privacy consent. */
  privacyRequired: 'privacyRequired',
  /** Uniqueness violation on `email` — the one genuinely reachable 4xx. */
  emailTaken: 'emailTaken',
  /** Anything unexpected; the client shows its own generic message. */
  submitFailed: 'submitFailed',
} as const

export type ApiErrorCode = (typeof API_ERRORS)[keyof typeof API_ERRORS]

export type ApiErrorPayload = {
  /** Schema path of the offending field, when there is one. */
  field?: string
  code?: ApiErrorCode
}
