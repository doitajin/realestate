import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

/**
 * Locale parity gate for localized content.
 *
 * Boots the real Payload config, derives every `localized: true` field path from
 * the definitions (so it can never drift from the schema), then reads each
 * document in both locales and reports any path whose Arabic coverage is below
 * its English coverage.
 *
 * This is the regression gate for the defect this work fixed: the schema
 * supported Arabic, but not a single `ar` row existed.
 *
 * ── Scope is derived, not listed ───────────────────────────────────────────
 * The scope is every collection **and global** that declares at least one
 * localized field. An earlier version hardcoded three collection slugs while
 * claiming it could not drift — so when six more scopes were localized, the gate
 * silently kept checking only the original three. Deriving the list is what
 * makes the claim true; globals are included because they localize through a
 * different API (`findGlobal`) and were never covered at all.
 *
 * Exit code 1 when any gap is found, so it can be wired into CI.
 *
 * Usage:
 *   npx tsx scripts/verify-locale-parity.ts
 *   npx tsx scripts/verify-locale-parity.ts --collection=projects
 *   npx tsx scripts/verify-locale-parity.ts --global=site-settings
 */

const DEFAULT_LOCALE = 'en'
const TARGET_LOCALE = 'ar'

/**
 * Reads must **not** fall back to the default locale.
 *
 * Payload's `fallbackLocale` defaults to the config's fallback (`en`), so a
 * document with no `ar` row returns the English values for `locale: 'ar'`. A
 * gate that counts non-empty strings then reports "ar 7/7" for a table whose
 * `_locales` holds **seven `en` rows and zero `ar` rows** — a false green that
 * is indistinguishable from real coverage. Measured on this project:
 * `notification_templates_locales` is en=7/ar=0, yet the fallback-enabled gate
 * called it fully covered. `false` disables the fallback, so a missing
 * translation reads as empty and is counted as the gap it is.
 */
const NO_FALLBACK = false

const onlyCollection = process.argv.find((a) => a.startsWith('--collection='))?.split('=')[1]
const onlyGlobal = process.argv.find((a) => a.startsWith('--global='))?.split('=')[1]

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

type Scope = { kind: 'collection' | 'global'; slug: string; paths: string[]; en: any[]; ar: any[] }

/** Reports one scope and returns the number of gaps found. */
function reportScope({ kind, slug, paths, en, ar }: Scope): number {
  const arById = new Map(ar.map((d: any) => [String(d.id), d]))
  console.log(`\n=== ${slug} (${kind}) — ${en.length} doc(s), ${paths.length} localized path(s) ===`)

  if (!paths.length) {
    console.log('  (no localized fields)')
    return 0
  }

  const gaps: string[] = []
  for (const path of paths) {
    let enFilled = 0
    let arFilled = 0
    let arOnly = 0
    let translated = 0

    for (const doc of en) {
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
        : `en ${enFilled}/${en.length} · ar ${arFilled}/${en.length}` +
          (missingAr ? ` — ${enFilled - translated} missing ar` : '') +
          (missingEn ? ` — ${arOnly} missing en` : '')
    console.log(`  ${mark} ${path.padEnd(34)} ${note}`)
  }

  if (gaps.length) console.log(`  → ${gaps.length} gap(s): ${gaps.join(', ')}`)
  return gaps.length
}

async function main() {
  const payload = await getPayload({ config: await config })

  const allCollections = payload.config.collections
    .map((c: any) => ({ slug: c.slug as string, paths: collectLocalizedPaths(c.fields as any[]) }))
    .filter((c) => c.paths.length > 0)

  const allGlobals = (payload.config.globals ?? [])
    .map((g: any) => ({ slug: g.slug as string, paths: collectLocalizedPaths(g.fields as any[]) }))
    .filter((g) => g.paths.length > 0)

  // Narrowing: `--collection` covers collections only, `--global` globals only,
  // neither means everything. Narrowing must exclude the other kind, otherwise
  // "check this one scope" would still sweep the whole project.
  const collections = onlyGlobal
    ? []
    : onlyCollection
      ? allCollections.filter((c) => c.slug === onlyCollection)
      : allCollections

  const globals = onlyCollection
    ? []
    : onlyGlobal
      ? allGlobals.filter((g) => g.slug === onlyGlobal)
      : allGlobals

  if (onlyCollection && !collections.length) {
    console.log(`!! no collection with localized fields matches "${onlyCollection}"`)
    process.exit(1)
  }
  if (onlyGlobal && !globals.length) {
    console.log(`!! no global with localized fields matches "${onlyGlobal}"`)
    process.exit(1)
  }

  console.log(
    `Scope: ${collections.length} collection(s), ${globals.length} global(s) with localized fields ` +
      `— derived from the config, not hardcoded.`,
  )

  let failures = 0

  for (const { slug, paths } of collections) {
    const [en, ar] = await Promise.all([
      payload.find({
        collection: slug as any,
        locale: DEFAULT_LOCALE,
        fallbackLocale: NO_FALLBACK,
        limit: 0,
        depth: 0,
        pagination: false,
      }),
      payload.find({
        collection: slug as any,
        locale: TARGET_LOCALE,
        fallbackLocale: NO_FALLBACK,
        limit: 0,
        depth: 0,
        pagination: false,
      }),
    ])
    failures += reportScope({ kind: 'collection', slug, paths, en: en.docs, ar: ar.docs })
  }

  for (const { slug, paths } of globals) {
    const [en, ar] = await Promise.all([
      payload.findGlobal({ slug: slug as any, locale: DEFAULT_LOCALE, fallbackLocale: NO_FALLBACK, depth: 0 }),
      payload.findGlobal({ slug: slug as any, locale: TARGET_LOCALE, fallbackLocale: NO_FALLBACK, depth: 0 }),
    ])
    failures += reportScope({ kind: 'global', slug, paths, en: [en], ar: [ar] })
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
