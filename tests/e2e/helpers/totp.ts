/**
 * Minimal RFC 6238 TOTP generator (no external dependency).
 *
 * Used by the MFA spec to compute the 6-digit code the app expects for the
 * seeded `TEST_MFA_SECRET`. The app implements RFC 6238 TOTP (see
 * `src/app/(dashboard)/[locale]/dashboard/mfa/MfaClient.tsx`), so a standalone
 * implementation here keeps the E2E suite self-contained.
 */
import { createHmac } from 'node:crypto'

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/=+$/, '')
  let bits = ''
  for (const char of clean) {
    const value = BASE32_ALPHABET.indexOf(char)
    if (value < 0) continue
    bits += value.toString(2).padStart(5, '0')
  }
  const bytes: number[] = []
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2))
  }
  return Buffer.from(bytes)
}

/** Returns the current TOTP for `secret` (default: 6 digits, 30s step). */
export function totp(secret: string, digits = 6, step = 30, forTime: number = Date.now()): string {
  const counter = Math.floor(forTime / 1000 / step)
  const buffer = Buffer.alloc(8)
  buffer.writeBigUInt64BE(BigInt(counter))

  const hmac = createHmac('sha1', base32Decode(secret)).digest()
  const offset = hmac[hmac.length - 1] & 0x0f
  const binary = (hmac.readUInt32BE(offset) & 0x7fffffff) % 10 ** digits
  return binary.toString().padStart(digits, '0')
}
