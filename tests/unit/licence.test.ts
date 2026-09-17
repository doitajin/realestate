import { describe, expect, it } from 'vitest'
import { LICENCE_WARNING_DAYS, isLicenceExpired, isLicenceExpiringSoon } from '@/lib/licence'

const NOW = new Date('2026-09-17T00:00:00.000Z')
const daysFromNow = (days: number) =>
  new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000).toISOString()

describe('isLicenceExpired', () => {
  it('is false for a missing or blank date (nothing recorded yet)', () => {
    expect(isLicenceExpired(undefined, NOW)).toBe(false)
    expect(isLicenceExpired(null, NOW)).toBe(false)
    expect(isLicenceExpired('', NOW)).toBe(false)
  })

  it('is false for an unparseable date (fails open, not throws)', () => {
    expect(isLicenceExpired('not-a-date', NOW)).toBe(false)
  })

  it('is true only when the expiry date is strictly in the past', () => {
    expect(isLicenceExpired(daysFromNow(-1), NOW)).toBe(true)
    expect(isLicenceExpired(daysFromNow(0), NOW)).toBe(false)
    expect(isLicenceExpired(daysFromNow(30), NOW)).toBe(false)
  })
})

describe('isLicenceExpiringSoon', () => {
  it('is false when no date is recorded or the value is unparseable', () => {
    expect(isLicenceExpiringSoon(undefined, NOW)).toBe(false)
    expect(isLicenceExpiringSoon('garbage', NOW)).toBe(false)
  })

  it('flags licences expiring within the warning window', () => {
    expect(isLicenceExpiringSoon(daysFromNow(10), NOW)).toBe(true)
    expect(isLicenceExpiringSoon(daysFromNow(LICENCE_WARNING_DAYS), NOW)).toBe(true)
  })

  it('does not flag licences comfortably in the future', () => {
    expect(isLicenceExpiringSoon(daysFromNow(LICENCE_WARNING_DAYS + 1), NOW)).toBe(false)
    expect(isLicenceExpiringSoon(daysFromNow(365), NOW)).toBe(false)
  })

  it('already-expired licences also count as expiring soon', () => {
    expect(isLicenceExpiringSoon(daysFromNow(-5), NOW)).toBe(true)
  })
})
