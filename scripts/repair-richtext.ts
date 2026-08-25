/**
 * Repair Properties whose `description` (Lexical rich-text) field was saved
 * as a plain string instead of a serialized editor-state object.
 *
 * Symptoms: editing a property in the admin throws
 *   "The value passed to the Lexical editor is not an object..."
 *
 * This rewrites every string value (per locale) into a valid Lexical
 * state. Idempotent and safe to re-run.
 *
 * Run: `npx tsx scripts/repair-richtext.ts`
 */

import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { coerceRichText } from '../src/lib/richtext'

const watchdog = setTimeout(() => {
  console.error('Repair timed out.')
  process.exit(1)
}, 600000)

async function main() {
  const payload = await getPayload({ config: (await config) as any })

  let page = 1
  let repaired = 0
  let scanned = 0

  while (true) {
    const res = await payload.find({
      collection: 'properties',
      limit: 100,
      page,
      locale: 'all',
      depth: 0,
      select: { description: true },
    })

    if (res.docs.length === 0) break

    for (const doc of res.docs as Array<{ id: number | string; description?: unknown }>) {
      scanned++
      const fixed = coerceRichText(doc.description)
      // Only update when something actually changed.
      if (JSON.stringify(fixed) !== JSON.stringify(doc.description)) {
        await payload.update({
          collection: 'properties',
          id: doc.id,
          locale: 'all',
          data: { description: fixed } as any,
        })
        repaired++
        console.log(`✓ Repaired property ${doc.id}`)
      }
    }

    if (res.page === res.totalPages || res.docs.length < 100) break
    page++
  }

  console.log(`=== Rich-text repair complete: scanned ${scanned}, repaired ${repaired} ===`)
  clearTimeout(watchdog)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
