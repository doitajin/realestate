/**
 * Session-state navigation helpers.
 *
 * ## Why sign-in / sign-out must not use `router.push()` + `router.refresh()`
 *
 * Next.js keeps a client-side Router Cache of RSC payloads, including payloads
 * that were *prefetched* — `<Link>` prefetches whatever is in the viewport, and
 * the brand logo plus the public nav are on every storefront page. Every one of
 * those payloads carries the layout, and the layout renders `<Header user={…}>`.
 *
 * So the moment a signed-in user visits any page, the pages they are likely to
 * navigate to next are already cached **with their own header**. A soft
 * navigation after an auth change therefore re-renders the *previous* session:
 *
 *   - log out  → the header still shows the old user's avatar, Dashboard,
 *                Profile and Favorites links, and their unread badge;
 *   - switch user (customer → admin, admin → customer) → the header keeps the
 *                previous role's menu, so an admin sees customer links and no
 *                CMS link.
 *
 * `router.refresh()` does not rescue this: it is dispatched while the `push()`
 * is still in flight, so it invalidates the cache for the route being left
 * rather than the one being entered. Measured on Next 16.3 — see
 * `_repro-session.ts` / `_repro-journey.ts` history.
 *
 * A full page load discards the whole Router Cache and re-reads the session
 * from the server, which is the only reliable way to render the *new* session.
 * `MfaClient` already worked this way; these helpers make that the rule.
 *
 * Anything that changes *who is signed in* — sign in, sign out, register,
 * role switch — must navigate with `hardNavigate()`. Same-user mutations
 * (editing a profile, saving a favourite) are unaffected and may keep using
 * `router.refresh()`.
 */

/** Full page load. Discards the client Router Cache so the new session renders. */
export function hardNavigate(url: string): void {
  if (typeof window === 'undefined') return
  window.location.assign(url)
}

/**
 * Validate a `?redirect=` target before navigating to it.
 *
 * Only same-origin, path-only targets are accepted. Absolute URLs
 * (`https://evil.example`), protocol-relative URLs (`//evil.example`) and
 * backslash tricks (`/\evil.example`) are rejected — otherwise `?redirect=`
 * is an open redirect.
 */
export function safeRedirectTarget(raw: string | null | undefined): string | null {
  if (!raw) return null
  if (!raw.startsWith('/')) return null
  if (raw.startsWith('//') || raw.startsWith('/\\')) return null
  if (raw.includes('\\')) return null
  return raw
}

/** Read `?redirect=` from the current URL and sanitise it. */
export function currentRedirectTarget(): string | null {
  if (typeof window === 'undefined') return null
  return safeRedirectTarget(new URLSearchParams(window.location.search).get('redirect'))
}
