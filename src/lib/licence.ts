/**
 * Licence validity helpers (Royal Decree 79/2025).
 *
 * Brokerage and development activity may only be carried out under a licence
 * that is currently in force, so the expiry date is treated as meaningful data
 * rather than a passive record.
 */

/** Number of days before expiry at which we start warning admins. */
export const LICENCE_WARNING_DAYS = 30

/** True when `iso` is a date strictly in the past. */
export function isLicenceExpired(iso?: string | null, now: Date = new Date()): boolean {
  if (!iso) return false
  const expiry = new Date(iso)
  if (Number.isNaN(expiry.getTime())) return false
  return expiry.getTime() < now.getTime()
}

/** True when the licence expires within `LICENCE_WARNING_DAYS` (or already has). */
export function isLicenceExpiringSoon(iso?: string | null, now: Date = new Date()): boolean {
  if (!iso) return false
  const expiry = new Date(iso)
  if (Number.isNaN(expiry.getTime())) return false
  const threshold = now.getTime() + LICENCE_WARNING_DAYS * 24 * 60 * 60 * 1000
  return expiry.getTime() <= threshold
}
