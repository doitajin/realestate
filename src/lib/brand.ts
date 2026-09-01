/**
 * Client-safe brand name + domain accessors.
 *
 * Use these in `'use client'` components (where `getSiteBrand()` is not
 * available) and in any context where reading the Payload `site-settings`
 * global would be too expensive (e.g. static metadata strings, email
 * transport).
 *
 * The values are read from public env vars so they can be configured per
 * environment without a database round-trip:
 *  - `NEXT_PUBLIC_BRAND_NAME` — display name (e.g. "Acme Properties").
 *    Defaults to `RealEstate.om` so legacy code keeps rendering until the
 *    env var is set.
 *  - `NEXT_PUBLIC_BRAND_DOMAIN` — bare hostname used to build email
 *    addresses (`no-reply@<domain>`). Defaults to `realestate.om`.
 *
 * For server components, prefer `getSiteBrand()` from `@/lib/siteSettings`
 * so the brand stays in sync with the `site-settings` Payload global.
 */
export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME || 'RealEstate.om'
export const BRAND_DOMAIN = process.env.NEXT_PUBLIC_BRAND_DOMAIN || 'realestate.om'
export const BRAND_FROM_EMAIL = `no-reply@${BRAND_DOMAIN}`
