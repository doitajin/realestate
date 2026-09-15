import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

/**
 * Locale parity gate for the content collections.
 *
 * Boots the real Payload config, derives every `localized: true` field path from
 * the collection definitions (so it can never drift from the schema), then reads
 * each document in both locales and reports any path whose Arabic coverage is
 * below its English coverage.
 *
 * This is the regression gate for the defect this work fixed: the schema
 * supported Arabic, but not a single `ar` row existed.
 *
 * Exit code 1 when any gap is found, so it can be wired into CI.
 *
 * Usage:
 *   npx tsx scripts/verify-locale-parity.ts
 *   npx tsx scripts/verify-locale-parity.ts --collection=projects
 */

const COLLECTIONS = ['projects', 'developers', 'properties']
const DEFAULT_LOCALE = 'en'
const TARGET_LOCALE = 'ar'

const only = process.argv.find((a) => a.startsWith('--collection='))?.split('=')[1]
const targets = only ? COLLECTIONS.filter((c) => c === only) : COLLECTIONS

/** Walk a field list and return every localized field as a dotted path. */
function collectLocalizedPaths(fields: any[], prefix: string[] = []): string[] {
  const out: string[] = []
  for (const f of fields ?? []) {
    if (!f || typeof f !== 'object') continue
    const name: string | undefined = f.name

    switch (f.type) {
      case 'tabs':
        for (const tab of f.tabs ?? []) {
          out.push(...collectLocalizedPaths(tab.fields ?? [], prefix))
        }
        break
      case 'row':
      case 'collapsible':
        out.push(...collectLocalizedPaths(f.fields ?? [], prefix))
        break
      case 'group':
        out.push(...collectLocalizedPaths(f.fields ?? [], name ? [...prefix, name] : prefix))
        break
      case 'array':
        out.push(...collectLocalizedPaths(f.fields ?? [], name ? [...prefix, `${name}[]`] : prefix))
        break
      default:
        if (f.localized && name) out.push([...prefix, name].join('.'))
    }
  }
  return out
}

/** Resolve a dotted path (`a.b[].c`) to the list of leaf values it points at. */
function readPath(doc: any, path: string): unknown[] {
  let current: any[] = [doc]

  for (const segment of path.split('.')) {
    const isArray = segment.endsWith('[]')
    const key = isArray ? segment.slice(0, -2) : segment
    const next: any[] = []

    for (const node of current) {
      if (!node || typeof node !== 'object') continue
      const value = node[key]
      if (isArray) {
        if (Array.isArray(value)) next.push(...value)
      } else if (value !== undefined && value !== null) {
        next.push(value)
      }
    }
    current = next
  }
  return current
}

const hasText = (v: unknown): boolean => {
  if (typeof v === 'string') return v.trim().length > 0
  if (typeof v === 'number' || typeof v === 'boolean') return true
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    if (typeof o.root === 'object') return JSON.stringify(o).length > 2
    return Object.values(o).some((x) => typeof x === 'string' && x.trim().length > 0)
  }
  return false
}

async function main() {
  const payload = await getPayload({ config: await config })
  let failures = 0

  for (const slug of targets) {
    const collection = payload.config.collections.find((c) => c.slug === slug)
    if (!collection) {
      console.log(`!! collection not found in config: ${slug}`)
      failures++
      continue
    }

    const paths = collectLocalizedPaths(collection.fields as any[])
    const [en, ar] = await Promise.all([
      payload.find({ collection: slug as any, locale: DEFAULT_LOCALE, limit: 0, depth: 0, pagination: false }),
      payload.find({ collection: slug as any, locale: TARGET_LOCALE, limit: 0, depth: 0, pagination: false }),
    ])

    const arById = new Map(ar.docs.map((d: any) => [String(d.id), d]))
    console.log(`\n=== ${slug} — ${en.docs.length} docs, ${paths.length} localized paths ===`)

    const gaps: string[] = []
    for (const path of paths) {
      let enFilled = 0
      let arFilled = 0
      let arOnly = 0
      let translated = 0

      for (const doc of en.docs as any[]) {
        const enValues = readPath(doc, path)
        const arValues = readPath(arById.get(String(doc.id)) ?? {}, path)
        const enCount = enValues.filter(hasText).length
        const arCount = arValues.filter(hasText).length
        if (enCount > 0) enFilled++
        if (arCount > 0) arFilled++
        if (enCount > 0 && arCount >= enCount) translated++
        if (enCount === 0 && arCount > 0) arOnly++
      }

      // Two failure modes: English content with no Arabic (the original defect),
      // and Arabic content with no English (default locale renders blank).
      const missingAr = enFilled > 0 && translated < enFilled
      const missingEn = arOnly > 0
      if (missingAr) gaps.push(`${path} (no ar)`)
      if (missingEn) gaps.push(`${path} (no en)`)

      const mark = missingAr || missingEn ? '✗' : enFilled === 0 && arFilled === 0 ? '·' : '✓'
      const note =
        enFilled === 0 && arFilled === 0
          ? 'no content in either locale'
          : `en ${enFilled}/${en.docs.length} · ar ${arFilled}/${en.docs.length}` +
            (missingAr ? ` — ${enFilled - translated} missing ar` : '') +
            (missingEn ? ` — ${arOnly} missing en` : '')
      console.log(`  ${mark} ${path.padEnd(34)} ${note}`)
    }

    if (gaps.length) {
      failures += gaps.length
      console.log(`  → ${gaps.length} gap(s): ${gaps.join(', ')}`)
    }
  }

  console.log(
    failures === 0
      ? '\nPASS — every localized field has full Arabic coverage.'
      : `\nFAIL — ${failures} path(s) have incomplete Arabic coverage.`,
  )
  process.exit(failures === 0 ? 0 : 1)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
