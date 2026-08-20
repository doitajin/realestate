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
