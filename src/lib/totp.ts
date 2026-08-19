// Dependency-free TOTP (RFC 6238) using Web Crypto (available in Node 18+ and
// the browser). Used for admin/super_admin MFA (spec §44, §68).

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function generateBase32Secret(length = 20): string {
  const bytes = new Uint8Array(length)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  let bits = ''
  for (let i = 0; i < bytes.length; i++) {
    bits += bytes[i].toString(2).padStart(8, '0')
  }
  let out = ''
  for (let i = 0; i + 5 <= bits.length; i += 5) {
    out += BASE32_ALPHABET[parseInt(bits.slice(i, i + 5), 2)]
  }
  return out
}

function base32Decode(input: string): Uint8Array {
  const clean = input.replace(/=+$/, '').toUpperCase().replace(/\s/g, '')
  let bits = ''
  for (const c of clean) {
    const idx = BASE32_ALPHABET.indexOf(c)
    if (idx === -1) continue
    bits += idx.toString(2).padStart(5, '0')
  }
  const bytes: number[] = []
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2))
  }
  return new Uint8Array(bytes)
}

function leftPad(num: number, size: number): string {
  let s = num.toString()
  while (s.length < size) s = '0' + s
  return s
}

export async function generateTOTP(secret: string, digits = 6, period = 30, timestamp = Date.now()): Promise<string> {
  const counter = Math.floor(timestamp / 1000 / period)
  const buf = new ArrayBuffer(8)
  const view = new DataView(buf)
  // Write counter as unsigned 64-bit big-endian (high 32 bits assumed 0 for our purposes)
  view.setUint32(4, counter)
  const key = await crypto.subtle.importKey(
    'raw',
    base32Decode(secret),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  )
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf))
  const offset = sig[sig.length - 1] & 0x0f
  const binary =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff)
  const otp = binary % 10 ** digits
  return leftPad(otp, digits)
}

/** Accept the code if it matches the current or previous window (clock skew). */
export async function verifyTOTP(secret: string, token: string, digits = 6, period = 30): Promise<boolean> {
  const clean = token.replace(/\s/g, '')
  if (!/^\d+$/.test(clean)) return false
  const now = Date.now()
  for (const drift of [0, -period * 1000, period * 1000]) {
    const expected = await generateTOTP(secret, digits, period, now + drift)
    if (expected === clean) return true
  }
  return false
}
