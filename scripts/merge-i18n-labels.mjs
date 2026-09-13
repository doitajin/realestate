/**
 * Merges the codemod's extracted keys into the canonical i18n catalogues.
 *
 * Reads `scripts/.i18n-extracted.{en,ar}.json` and merges them into
 * `src/i18n/collections.{en,ar}.json`, preserving existing entries and writing
 * a stable, alphabetically sorted file.
 *
 *   node scripts/merge-i18n-labels.mjs [--write]
 */
import { readFileSync, writeFileSync } from 'fs'

const WRITE = process.argv.includes('--write')

const sortObj = (o) =>
  Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]))

for (const lang of ['en', 'ar']) {
  const target = `src/i18n/collections.${lang}.json`
  const existing = JSON.parse(readFileSync(target, 'utf8'))
  const extracted = JSON.parse(
    readFileSync(`scripts/.i18n-extracted.${lang}.json`, 'utf8'),
  )

  const conflicts = []
  for (const [k, v] of Object.entries(extracted)) {
    if (k in existing && existing[k] !== v) {
      conflicts.push(`${k}\n    existing: ${JSON.stringify(existing[k])}\n    extracted: ${JSON.stringify(v)}`)
    }
  }

  const merged = sortObj({ ...existing, ...extracted })

  console.log(`[${lang}] existing=${Object.keys(existing).length} extracted=${Object.keys(extracted).length} merged=${Object.keys(merged).length}`)
  if (conflicts.length) {
    console.log(`[${lang}] OVERWRITES (${conflicts.length}):`)
    for (const c of conflicts.slice(0, 20)) console.log(`    ! ${c}`)
  }

  if (WRITE) writeFileSync(target, JSON.stringify(merged, null, 2) + '\n', 'utf8')
}

console.log(WRITE ? 'Written.' : 'Dry run — pass --write to apply.')
