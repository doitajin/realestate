import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { writeFileSync } from 'node:fs'

/**
 * Dumps every URL-addressed slug, per collection and per locale, to JSON.
 *
 * ── Why this is a separate process from the HTTP check ─────────────────────
 * The checker used to boot Payload itself and then fetch the running server.
 * That put **two** Payload instances (and two DB pools) in play: the script's
 * pool competed with the server's, the server's queries started failing under
 * the contention, and it rendered its not-found page — so the checker reported
 * ~60 phantom failures against URLs that served fine from `curl`. Splitting the
 * DB read from the HTTP check removes the interference entirely.
 *
 * Usage: npx tsx scripts/dump-slugs.ts [outFile]
 */

const OUT = process.argv[2] ?? '.workbuddy-ai/tmp/slugs.json'

const COLLECTIONS: Array<{ slug: string; route: string; titleField: string; notFound: string }> = [
  { slug: 'properties', route: 'properties', titleField: 'title', notFound: 'Property not found' },
  { slug: 'projects', route: 'projects', titleField: 'name', notFound: 'Project not found' },
  { slug: 'developers', route: 'developers', titleField: 'name', notFound: 'Developer not found' },
  { slug: 'locations', route: 'locations', titleField: 'name', notFound: 'Location not found' },
]

async function main() {
  const payload = await getPayload({ config: await config })
  const out: Record<string, unknown> = {}

  for (const def of COLLECTIONS) {
    const perLocale: Record<string, Array<{ slug: string; label: string }>> = {}
    for (const locale of ['en', 'ar']) {
      const { docs } = await payload.find({
        collection: def.slug as never,
        locale: locale as never,
        // Fallback OFF: with it on, an untranslated doc returns the English
        // slug and the dump would claim coverage the locale does not have.
        fallbackLocale: false as never,
        limit: 0,
        pagination: false,
        depth: 0,
      })
      perLocale[locale] = (docs as any[])
        .map((d) => ({
          // `id` is what lets the checker pair the two locales' slugs for the
          // same document and test the cross-locale redirect in both directions.
          id: String(d.id),
          slug: typeof d.slug === 'string' ? d.slug.trim() : '',
          label: typeof d[def.titleField] === 'string' ? d[def.titleField] : '',
        }))
        .filter((d) => d.slug)
    }
    out[def.slug] = { ...def, locales: perLocale }
    console.log(
      `${def.slug}: en ${perLocale.en.length}, ar ${perLocale.ar.length}`,
    )
  }

  writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8')
  console.log(`\nwrote ${OUT}`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
