/**
 * Invariants for the stored AI API key — read-only by default.
 *
 * The key went through two independent failures that both surfaced as an opaque
 * provider error rather than a diagnosis:
 *
 *   1. `beforeChange` "restored" the key from `originalDoc`, which had already
 *      been through the field's own `afterRead` — so a plain re-save wrote the
 *      admin display mask over the real key. Every AI call then died with
 *      "Cannot convert argument to a ByteString … value of 8226" (U+2022 is the
 *      bullet the mask is made of).
 *   2. Nothing ever decrypted it, so the AES-256-GCM ciphertext was sent to the
 *      provider as the credential.
 *
 * The default checks are storage/use *shape*, which is why they can run without
 * calling a provider and without writing anything.
 *
 * Usage:
 *   npx tsx scripts/verify-ai-key-invariants.ts               # read-only
 *   npx tsx scripts/verify-ai-key-invariants.ts --round-trip  # + write test
 *
 * `--round-trip` is the only mode that writes, and it needs to: the shape checks
 * cannot see failure 2, because base64 ciphertext IS header-safe — the stored
 * value and the resolved value both look fine while the key is unusable. Only a
 * save/read cycle catches that. It snapshots the live value first and restores
 * it in a `finally`, so a crash cannot leave a test key behind.
 */
import 'dotenv/config'
import { pathToFileURL } from 'node:url'
import { Client } from 'pg'
import { AI_KEY_MASK, encryptSecret, isEncryptedSecret } from '../src/lib/ai/crypto'
import { getAISettings, invalidateAICache } from '../src/lib/ai/config'

/**
 * `null` when the stored value is acceptable. Acceptable means: absent, or the
 * ciphertext this app writes. Everything else is a problem — the mask is a
 * display artifact, and plaintext means a key is sitting in the database
 * unencrypted.
 */
export function storedKeyProblem(stored: string | null | undefined): string | null {
  if (stored === null || stored === undefined || stored === '') return null
  if (stored === AI_KEY_MASK) return 'the stored value is the admin display mask'
  if (!isEncryptedSecret(stored)) {
    return 'the stored value is neither empty nor ciphertext (plaintext at rest, or an unknown format)'
  }
  return null
}

/**
 * `null` when the key can legally be sent in an HTTP header. Headers are
 * Latin-1; anything above U+00FF makes `fetch` throw
 * "Cannot convert argument to a ByteString … value of 8226".
 */
export function keySendabilityProblem(apiKey: string | undefined): string | null {
  if (!apiKey) return null
  const bad = [...apiKey].find((ch) => ch.codePointAt(0)! > 0xff)
  return bad
    ? `the resolved key contains U+${bad.codePointAt(0)!.toString(16).toUpperCase()} (not sendable in a header)`
    : null
}

let failures = 0
const report = (label: string, problem: string | null, detail = '') => {
  if (problem) {
    console.log('  FAIL  %s — %s', label, problem)
    failures++
  } else {
    console.log('  ok    %s%s', label, detail ? ` — ${detail}` : '')
  }
}

const TEST_KEY = 'INVARIANT-TEST-KEY-do-not-keep'

async function readStored(client: Client): Promise<string | null> {
  const { rows } = await client.query('SELECT ai_ai_api_key FROM site_settings WHERE id = 1')
  return rows.length ? (rows[0].ai_ai_api_key as string | null) : null
}

async function shapeChecks(client: Client): Promise<void> {
  const stored = await readStored(client)
  const shape = stored === null || stored === '' ? 'empty' : 'ciphertext'
  report('site_settings.ai_ai_api_key', storedKeyProblem(stored), shape)

  const settings = await getAISettings()
  report(
    'resolved apiKey is sendable',
    keySendabilityProblem(settings?.apiKey),
    settings ? `source=${settings.source} keySource=${settings.keySource}` : 'nothing configured',
  )
}

/**
 * Enter a key, re-read it as the admin form does, save that back, and assert the
 * key survived. Restores the original value whatever happens.
 */
async function roundTrip(client: Client): Promise<void> {
  const original = await readStored(client)
  const { getPayload } = await import('payload')
  const config = (await import('../src/payload.config')).default
  const payload = await getPayload({ config: await config })

  const { rows } = await client.query(
    `SELECT id, email FROM users WHERE role = 'super_admin' ORDER BY id LIMIT 1`,
  )
  const user = { id: rows[0].id, email: rows[0].email, role: 'super_admin', collection: 'users' }
  const { rows: modelRows } = await client.query('SELECT ai_model FROM site_settings WHERE id = 1')

  try {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: {
        ai: { enabled: true, provider: 'google', model: modelRows[0].ai_model ?? '', aiApiKey: TEST_KEY },
      } as never,
      user: user as never,
      overrideAccess: true,
      depth: 0,
    })
    const entered = await readStored(client)
    report(
      'entering a key stores ciphertext',
      entered !== TEST_KEY && isEncryptedSecret(String(entered)) ? null : `stored ${JSON.stringify(String(entered).slice(0, 16))}…`,
    )

    invalidateAICache()
    const resolved = await getAISettings()
    report(
      'resolver returns the DECRYPTED key',
      resolved?.apiKey === TEST_KEY ? null : 'the ciphertext is being sent as the credential',
      resolved?.apiKey === TEST_KEY ? 'plaintext' : 'not plaintext',
    )

    // The admin form reads through the field's afterRead, so it sees the mask.
    const form = (await payload.findGlobal({
      slug: 'site-settings',
      user: user as never,
      overrideAccess: true,
      depth: 0,
    })) as never as { ai: Record<string, unknown> }
    report('admin form shows the mask', form.ai.aiApiKey === AI_KEY_MASK ? null : 'form value is not the mask')

    // Re-saving the untouched form must not touch the stored key.
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { ai: form.ai } as never,
      user: user as never,
      overrideAccess: true,
      depth: 0,
    })
    report(
      're-save keeps the stored ciphertext',
      (await readStored(client)) === entered ? null : 'the re-save overwrote the key (this is the mask bug)',
    )
  } finally {
    await client.query('UPDATE site_settings SET ai_ai_api_key = $1 WHERE id = 1', [original])
    invalidateAICache()
    console.log('  (restored the original stored value)')
  }
}

async function main(): Promise<void> {
  const client = new Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  try {
    await shapeChecks(client)
    if (process.argv.includes('--round-trip')) {
      console.log('\n  round trip (writes, then restores):')
      await roundTrip(client)
    }
  } finally {
    await client.end().catch(() => {})
  }

  console.log('\n%s', failures ? `${failures} invariant(s) violated` : 'all invariants hold')
  // Explicit exit: booting Payload leaves its connection pool open, so the
  // process would otherwise hang instead of returning a status to a caller.
  process.exit(failures ? 1 : 0)
}

// Only run when executed directly: the checkers above are the part worth
// break-testing, and a module that hits the database on import cannot be
// imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
