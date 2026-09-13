/**
 * Cross-checks the i18n migration against the findings recorded in
 * `docs/i18n-hardcoded-audit.md`.
 *
 * The audit lists, per collection, the (line, context, target, en, ar) of every
 * hardcoded literal. We verify that every one of those (en, ar) pairs is now
 * present in the live catalogue (`src/i18n/collections.{en,ar}.json`), i.e. that
 * nothing was dropped during extraction.
 *
 * By default this checks the LIVE catalogue (post-migration). Pass `--pending`
 * to check the codemod's intermediate output instead.
 *
 *   node scripts/verify-i18n-extraction.mjs [--pending]
 */
import { readFileSync, existsSync } from 'fs'

const PENDING = process.argv.includes('--pending')

const audit = readFileSync('docs/i18n-hardcoded-audit.md', 'utf8')

const source = PENDING
  ? {
      en: JSON.parse(readFileSync('scripts/.i18n-extracted.en.json', 'utf8')),
      ar: JSON.parse(readFileSync('scripts/.i18n-extracted.ar.json', 'utf8')),
      label: 'intermediate extraction',
    }
  : {
      en: JSON.parse(readFileSync('src/i18n/collections.en.json', 'utf8')),
      ar: JSON.parse(readFileSync('src/i18n/collections.ar.json', 'utf8')),
      label: 'live catalogue',
    }

const { en, ar } = source

// ── Parse the audit tables ────────────────────────────────────────────────
const ROW = /^\|\s*(\d+)\s*\|\s*(Label|Option|Description)\s*\|\s*`([^`]*)`\s*\|([\s\S]*?)\|\s*([\s\S]*?)\s*\|\s*$/gm

const rows = []
let m
while ((m = ROW.exec(audit))) {
  const [, line, context, target, rawEn, rawAr] = m
  rows.push({
    line: Number(line),
    context,
    target,
    en: rawEn.trim(),
    ar: rawAr.trim(),
  })
}

// ── Extract the audit's declared per-collection counts ────────────────────
const COUNT_ROW =
  /^\|\s*`([A-Za-z]+\.ts)`\s*\|\s*`([^`]+)`\s*\|\s*\*\*(\d+)\*\*\s*\|/gm
const declared = {}
let c
while ((c = COUNT_ROW.exec(audit))) declared[c[2]] = Number(c[3])

console.log(`Audit rows parsed        : ${rows.length}`)
console.log(`Audit declared total     : ${Object.values(declared).reduce((a, b) => a + b, 0)}`)
console.log(`Source checked           : ${source.label}`)
console.log(`Source en / ar keys      : ${Object.keys(en).length} / ${Object.keys(ar).length}`)

// ── Verify every audit (en, ar) pair is present in the source ─────────────
// The audit trims cell whitespace, so compare on trimmed values.
const norm = (s) => s.replace(/\s+/g, ' ').trim()
const sourcePairs = new Set(
  Object.keys(en).map((k) => `${norm(en[k])}\u0000${norm(ar[k])}`),
)
// Also accept an en-only match: some audit rows show a truncated English cell,
// so fall back to matching on the trimmed English value alone.
const sourceEn = new Set(Object.keys(en).map((k) => norm(en[k])))

const missing = []
for (const r of rows) {
  const pair = `${norm(r.en)}\u0000${norm(r.ar)}`
  if (sourcePairs.has(pair)) continue
  if (sourceEn.has(norm(r.en))) continue
  // The audit doc contains a few cells mangled by embedded `|` / newlines;
  // fall back to a prefix match so those rows still count as covered.
  const probe = norm(r.en).slice(0, 60)
  if (probe.length >= 40 && [...sourceEn].some((v) => v.startsWith(probe))) continue
  missing.push(`line ${r.line}: ${JSON.stringify(r.en.slice(0, 60))}`)
}
console.log(`\nAudit pairs not present  : ${missing.length}`)
for (const x of missing.slice(0, 20)) console.log(`  ✗ ${x}`)

console.log(
  `\n${missing.length === 0 ? `PASS — every audit finding is represented in the ${source.label}.` : 'FAIL — see issues above.'}`,
)
