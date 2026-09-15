/**
 * Audit — hardcoded user-facing English in the frontend layer.
 *
 * ## Why this exists
 *
 * The other gates cover Payload *config* (PART D / D2 of
 * `verify-collection-labels.ts`) and the *data* layer
 * (`verify-locale-parity.ts`). Neither can see a plain English string sitting
 * in JSX — and that is how English reaches `/ar` most often. This is the
 * frontend counterpart of `audit-localized-flags.ts`: an **audit**, not a
 * blocking gate, because deciding "is this string copy?" is a judgement call.
 *
 * ## What it finds
 *
 *   1. JSX text nodes            — `<h2>Recent Security Events</h2>`
 *   2. User-facing attributes    — `placeholder=`, `title=`, `aria-label=`, `alt=`
 *
 * A hit is skipped when the same line already resolves a translation
 * (`t('…')`, `tCommon('…')`, `tAdmin('…')`, …), since the copy is then already
 * coming from the catalogue.
 *
 * ## Buckets
 *
 *   TRANSLATABLE  English copy a user can read. This is the work list.
 *   NON_COPY      Technical values that look like prose: TS types (`Promise`),
 *                 brand/product names, unit suffixes. Allow-listed below.
 *
 * Usage:
 *   npx tsx scripts/audit-frontend-hardcoded.ts             # summary + per file
 *   npx tsx scripts/audit-frontend-hardcoded.ts --triage    # grouped by bucket
 *   npx tsx scripts/audit-frontend-hardcoded.ts --file=<substring>
 *   npx tsx scripts/audit-frontend-hardcoded.ts --strict    # exit 1 if TRANSLATABLE > 0
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const ARGS = process.argv.slice(2)
const TRIAGE = ARGS.includes('--triage')
const STRICT = ARGS.includes('--strict')
const FILE_FILTER = ARGS.find((a) => a.startsWith('--file='))?.slice('--file='.length)

/** Directories to walk, relative to the repo root. */
const SCAN_DIRS = ['src/app', 'src/components']

/** `>Some Text<` — a JSX text node on a single line. */
const JSX_TEXT = />\s*([A-Za-z][^<>{}]{2,80}?)\s*</g
/**
 * Attributes whose value is read by a human. Deliberately broader than the
 * obvious `placeholder`/`aria-label` set: this codebase passes user-visible
 * copy through component props too (`StatCard label=`, `DashboardSection
 * title=`, `BarChartCard valueLabel=`), and those are just as visible as a
 * literal text node. A narrow list silently undercounts.
 */
const USER_ATTR =
  /\b(placeholder|title|label|valueLabel|description|subtitle|heading|emptyText|hint|aria-label|alt|ctaLabel)="([A-Za-z][^"]{2,80})"/g
/** A translation lookup on this line means the copy is already resolved. */
const HAS_TRANSLATION = /\bt(?:Common|Admin|Form|Enum|Insights)?\(\s*['"`]/

/**
 * Exact strings that are not copy. Keep this list **short and justified** — a
 * long allow-list is how a real gap hides.
 */
const NON_COPY_EXACT = new Set([
  'Promise', // TS type leaking into the JSX_TEXT regex via `Promise.all(…)`
  'RealEstatePortal', // product/brand name — identical in both locales
  'WhatsApp', // brand name
  'PDF', // file format
  'RERA', // regulator acronym
])

/** Whole-string patterns that are not copy. */
const NON_COPY_PATTERN = [
  /^[A-Z][A-Z0-9]{1,7}$/, // acronyms: VIP, MFA, TOTP, QR, URL
  /^[a-z][a-z0-9-]*$/, // slugs / css-ish tokens
  /^[\d\s.,%°/#-]+$/, // numeric
  /^[A-Za-z]+\s*No\.\s*[\d/]+$/, // "License No. 1042/2026"
]

type Hit = { line: number; text: string; kind: 'text' | 'attr'; bucket: 'TRANSLATABLE' | 'NON_COPY' }

function bucketOf(text: string): Hit['bucket'] {
  if (NON_COPY_EXACT.has(text)) return 'NON_COPY'
  if (NON_COPY_PATTERN.some((r) => r.test(text))) return 'NON_COPY'
  return 'TRANSLATABLE'
}

function walk(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next') continue
      walk(abs, out)
    } else if (entry.name.endsWith('.tsx')) {
      out.push(abs)
    }
  }
  return out
}

const files: { rel: string; usesIntl: boolean; hits: Hit[] }[] = []

for (const dir of SCAN_DIRS) {
  for (const abs of walk(path.join(ROOT, dir))) {
    const rel = path.relative(ROOT, abs).split(path.sep).join('/')
    if (FILE_FILTER && !rel.includes(FILE_FILTER)) continue

    const src = fs.readFileSync(abs, 'utf8')
    const usesIntl = /next-intl/.test(src)
    const hits: Hit[] = []

    src.split(/\r?\n/).forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return

      // Attributes are checked even on a line that also resolves a translation:
      // `title={t('x')} valueLabel="Leads"` is a real mixed line, and the
      // attribute regex cannot match `attr={t(…)}` because the value starts with
      // `{`. Text nodes, by contrast, are skipped wholesale — a line containing a
      // lookup has its copy resolved.
      for (const m of line.matchAll(USER_ATTR)) {
        const text = `${m[1]}="${m[2]}"`
        hits.push({ line: i + 1, text, kind: 'attr', bucket: 'TRANSLATABLE' })
      }

      if (HAS_TRANSLATION.test(line)) return

      for (const m of line.matchAll(JSX_TEXT)) {
        const text = m[1].trim()
        if (text.length < 3) continue
        hits.push({ line: i + 1, text, kind: 'text', bucket: bucketOf(text) })
      }
    })

    if (hits.length) files.push({ rel, usesIntl, hits })
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
const all = files.flatMap((f) => f.hits.map((h) => ({ ...h, rel: f.rel })))
const translatable = all.filter((h) => h.bucket === 'TRANSLATABLE')
const nonCopy = all.filter((h) => h.bucket === 'NON_COPY')
const filesWithWork = files.filter((f) => f.hits.some((h) => h.bucket === 'TRANSLATABLE'))

console.log(`files scanned                : ${files.length} with hits`)
console.log(`candidate strings            : ${all.length}`)
console.log(`TRANSLATABLE                 : ${translatable.length} across ${filesWithWork.length} file(s)`)
console.log(`NON_COPY (allow-listed)      : ${nonCopy.length}`)
console.log(
  `  … of which lack next-intl  : ${filesWithWork.filter((f) => !f.usesIntl).length} file(s)`,
)

if (TRIAGE) {
  for (const bucket of ['TRANSLATABLE', 'NON_COPY'] as const) {
    const rows = all.filter((h) => h.bucket === bucket)
    console.log(`\n=== ${bucket} (${rows.length}) ===`)
    for (const r of rows) console.log(`  ${r.rel}:${r.line}  [${r.kind}]  ${r.text}`)
  }
} else {
  console.log('\nTRANSLATABLE by file:')
  const sorted = [...filesWithWork].sort(
    (a, b) =>
      b.hits.filter((h) => h.bucket === 'TRANSLATABLE').length -
      a.hits.filter((h) => h.bucket === 'TRANSLATABLE').length,
  )
  for (const f of sorted) {
    const n = f.hits.filter((h) => h.bucket === 'TRANSLATABLE').length
    console.log(`  ${String(n).padStart(3)}  ${f.usesIntl ? 'intl' : 'NO  '}  ${f.rel}`)
  }
}

if (STRICT && translatable.length) {
  console.log(`\nSTRICT FAIL — ${translatable.length} translatable string(s) remain.`)
  process.exit(1)
}
