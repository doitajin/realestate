/**
 * At-rest encryption for the central AI API key (docs rule #7 / §5).
 *
 * The key is encrypted with AES-256-GCM using a 32-byte key derived from
 * PAYLOAD_SECRET via SHA-256. Ciphertext is stored as `iv:authTag:ciphertext`
 * (all base64). On read, the admin field shows only a mask; the plaintext is
 * only ever available transiently during save / env sync.
 *
 * Rotating PAYLOAD_SECRET invalidates stored keys (operator must re-enter).
 */
import crypto from 'crypto'

const ALGO = 'aes-256-gcm'
const SEP = ':'

/**
 * The value the admin field shows in place of a stored key.
 *
 * It lives here, not in the global's config, because **three** places must agree
 * on the exact string and they cannot import each other:
 *   • `src/globals/SiteSettings.ts` — the field's `afterRead` returns it, and
 *     `beforeChange` must recognise it to avoid overwriting the real key;
 *   • `src/lib/ai/config.ts` — must treat it as "no key", never as a credential
 *     (a bullet is U+2022, which `fetch` rejects as a header value: "Cannot
 *     convert argument to a ByteString … value of 8226").
 * A copy that drifts by one character silently disables both guards, so it is
 * defined once and imported.
 */
export const AI_KEY_MASK = '••••••••••••••••'

/**
 * True when `value` is already the encrypted form this field stores.
 *
 * Guards against double encryption when a Local API caller reads the global
 * (no user ⇒ no mask) and writes the same document straight back: the
 * ciphertext would otherwise be encrypted a second time and become undecryptable.
 * Decryption is the test — a value that decrypts *is* ciphertext.
 */
export function isEncryptedSecret(value: string): boolean {
  if (!value.includes(SEP)) return false
  try {
    decryptSecret(value)
    return true
  } catch {
    return false
  }
}

function deriveKey(): Buffer {
  const secret = process.env.PAYLOAD_SECRET
  if (!secret) {
    throw new Error('PAYLOAD_SECRET is required to encrypt the AI API key.')
  }
  return crypto.createHash('sha256').update(secret).digest()
}

export function encryptSecret(plaintext: string): string {
  const key = deriveKey()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv(ALGO, key, iv)
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [
    iv.toString('base64'),
    tag.toString('base64'),
    enc.toString('base64'),
  ].join(SEP)
}

export function decryptSecret(payload: string): string {
  if (!payload || !payload.includes(SEP)) return payload // assume plaintext legacy
  const [ivB64, tagB64, encB64] = payload.split(SEP)
  const key = deriveKey()
  const decipher = crypto.createDecipheriv(
    ALGO,
    key,
    Buffer.from(ivB64, 'base64'),
  )
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'))
  const dec = Buffer.concat([
    decipher.update(Buffer.from(encB64, 'base64')),
    decipher.final(),
  ])
  return dec.toString('utf8')
}
