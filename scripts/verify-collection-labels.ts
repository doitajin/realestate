import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import configPromise from '../src/payload.config'

/**
 * Collection/global **admin-label coverage** gate.
 *
 * A different question from the other two gates:
 *
 *   - `audit-localized-flags`  → is the *data* localized?  (field `localized: true`)
 *   - `verify-locale-parity`   → is the *data* translated? (rows in `<table>_locales`)
 *   - this script              → is the *admin UI chrome* translated?
 *
 * ## Why `undefined` is the wrong signal
 *
 * Every collection builds labels from the flat catalogue:
 *   `label: labels['<slug>'].fields.<name>`  →  `{ en, ar }`
 *
 * The obvious check is "is `label` undefined?". **It does not work.** Payload's
 * config sanitisation *fills in a plain `string` label humanised from the field
 * name* before the config is ever readable. Verified by probing the resolved
 * config for `ai-usage`, whose source sets no labels at all:
 *
 *     field user   label="User"
 *     field day    label="Day"
 *     field count  label="Count"
 *
 * So the resolved label is never `undefined` for an ordinary field, and an
 * `undefined` check silently passes every real gap. The actual signal is:
 *
 *     a label that is a plain `string`  ⇒  English-only, identical in both locales
 *     a label that is an `{ en, ar }`   ⇒  correctly localized
 *
 * ## Why "plain string" alone is also not enough
 *
 * Payload's own built-in fields (`createdAt`, `updatedAt`,
 * `emailVerificationToken`, `loginAttempts`, `sessions`, upload `focalX`/`focalY`)
 * are auto-labelled the same way and are *not* project defects — Payload ships
 * its own translations for many of them. They are told apart by checking whether
 * the field name appears in the owning source file: if the project never
 * declares `name: 'createdAt'`, the field is a built-in and is excluded.
 *
 * Two further classes of plain-string label are *also* not gaps, because the
 * label is never rendered:
 *   - `type: 'ui'` — the field renders a custom component in place of the
 *     standard label + input, so the label is dead weight;
 *   - `admin.hidden: true` — the field is not rendered at all.
 * Both are skipped rather than reported.
 *
 * Parts:
 *   A  — every `labels[...]` accessor resolves in both catalogues (static)
 *   A2 — no catalogue key holds a blank value
 *   B  — project-authored labels that are plain strings / empty / half-translated
 *   C  — `ar === en` values (informational; often legitimate brand names)
 *
 * Usage: npx tsx scripts/verify-collection-labels.ts
 * Exit 1 when A, A2 or B finds an *actionable* gap. Deliberately-accepted gaps
 * (the currency data catalogue, third-party plugins, Payload internals) are
 * reported as informational and do not fail the gate.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CATALOGS = { en: 'src/i18n/collections.en.json', ar: 'src/i18n/collections.ar.json' }

const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'))
const cat = { en: readJson(CATALOGS.en) as Record<string, string>, ar: readJson(CATALOGS.ar) as Record<string, string> }
const enKeys = new Set(Object.keys(cat.en))
const arKeys = new Set(Object.keys(cat.ar))

type Gap = { where: string; key: string; kind: string; authored: boolean }

function walkSource(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkSource(full, out)
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full)
  }
  return out
}

const SOURCE_FILES = ['src/collections', 'src/globals'].flatMap((d) => walkSource(path.join(ROOT, d)))

/** slug -> owning source file, and the set of `name: '…'` literals per file. */
const slugToFile = new Map<string, string>()
const fileFieldNames = new Map<string, Set<string>>()

for (const file of SOURCE_FILES) {
  const src = fs.readFileSync(file, 'utf8')
  fileFieldNames.set(file, new Set([...src.matchAll(/name:\s*['"]([^'"]+)['"]/g)].map((m) => m[1])))
  for (const m of src.matchAll(/slug:\s*['"]([^'"]+)['"]/g)) {
    if (!slugToFile.has(m[1])) slugToFile.set(m[1], file)
  }
}

/**
 * True when the project actually declares this field (so a plain-string label
 * is a real gap rather than a Payload built-in).
 */
function isAuthored(scope: string, fieldPath: string): boolean {
  const slug = scope.replace(/^global:/, '')
  const file = slugToFile.get(slug)
  if (!file) return false
  const leaf = fieldPath.split('.').pop()?.replace(/\[\].*$/, '') ?? ''
  return fileFieldNames.get(file)?.has(leaf) ?? false
}

// ---------------------------------------------------------------------------
// Part A — static accessor coverage
// ---------------------------------------------------------------------------
const accessorGaps: Gap[] = []
const dynamicAccessors: string[] = []
let accessorCount = 0

/**
 * Catalogue accessors come in two equivalent spellings, and both are in use:
 *
 *   labels['utilities'].labels.singular.en
 *   labels['agent-applications'].options['status']['pending']
 *
 * Capture the whole chain after `labels[...]` — a run of `.ident` and
 * `['literal']` segments — then normalise bracket segments to dots.
 */
const ACCESSOR = /labels\[\s*['"]([^'"]+)['"]\s*\]((?:\s*\??\.\s*[A-Za-z0-9_]+|\s*\??\[\s*['"][^'"]+['"]\s*\])+)/g
const DYNAMIC = /labels\[\s*(?!['"])[^\]]+\]/g

for (const file of SOURCE_FILES) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/')
  const src = fs.readFileSync(file, 'utf8')

  for (const m of src.matchAll(DYNAMIC)) dynamicAccessors.push(`${rel}: ${m[0].trim()}`)

  for (const m of src.matchAll(ACCESSOR)) {
    accessorCount++
    const slug = m[1]
    const dotted = m[2].replace(/\[\s*['"]([^'"]+)['"]\s*\]/g, '.$1').replace(/^\s*\??\./, '')

    // A trailing `.en` / `.ar` usually selects a locale off a `{en, ar}` object,
    // so the key is the path without it. BUT an option value can legitimately BE
    // `en`/`ar` (e.g. `options['preferredLanguage']['en']`). Prefer the full path
    // and only strip the suffix if that misses.
    const candidates = [dotted]
    if (/\.(en|ar)$/.test(dotted)) candidates.push(dotted.replace(/\.(en|ar)$/, ''))
    const resolved = candidates.find(
      (c) => enKeys.has(`collections.${slug}.${c}`) || arKeys.has(`collections.${slug}.${c}`),
    )
    const key = `collections.${slug}.${resolved ?? candidates[candidates.length - 1]}`

    if (!enKeys.has(key)) accessorGaps.push({ where: rel, key, kind: 'missing en', authored: true })
    else if (!arKeys.has(key)) accessorGaps.push({ where: rel, key, kind: 'missing ar', authored: true })
  }
}

// ---------------------------------------------------------------------------
// Part A2 — catalogue keys holding a blank value
// ---------------------------------------------------------------------------
const emptyValues: string[] = []
for (const key of enKeys) {
  const en = cat.en[key]
  const ar = cat.ar[key]
  if (typeof en !== 'string' || typeof ar !== 'string') continue
  if (en.trim().length === 0) emptyValues.push(`${key}  (en is blank)`)
  else if (ar.trim().length === 0) emptyValues.push(`${key}  (ar is blank)`)
}

// ---------------------------------------------------------------------------
// Part B — resolved config
// ---------------------------------------------------------------------------
const config: any = await Promise.resolve(configPromise as any)
if (!Array.isArray(config.collections) || config.collections.length === 0) {
  console.error('FATAL: resolved config has no collections — refusing to report a false pass.')
  process.exit(2)
}

const isLoc = (v: any) => v && typeof v === 'object' && ('en' in v || 'ar' in v)
const isEmpty = (v: any) => (isLoc(v) ? !String(v.en ?? '').trim() && !String(v.ar ?? '').trim() : false)
const isHalf = (v: any) => (isLoc(v) ? !String(v.en ?? '').trim() || !String(v.ar ?? '').trim() : false)
const isRenderable = (v: any) => typeof v === 'function' || (v && typeof v === 'object' && '$$typeof' in v)
const isPlainString = (v: any) => typeof v === 'string' && v.trim().length > 0

const gaps: Gap[] = []
let labelledFieldCount = 0
let scopeCount = 0
let builtinPlainLabels = 0

function checkLabel(where: string, label: unknown, kind: string, authored: boolean): void {
  if (isRenderable(label)) return
  if (label === undefined) {
    // Descriptions are optional; a missing label is only worth noting when the
    // project actually declares the field.
    if (authored && !kind.includes('description')) {
      gaps.push({ where, key: '(none)', kind: `${kind} MISSING`, authored })
    }
    return
  }
  if (isPlainString(label)) {
    if (authored) {
      gaps.push({ where, key: JSON.stringify(label), kind: `${kind} NOT localized (plain string)`, authored })
    } else {
      builtinPlainLabels++ // Payload built-in, auto-labelled
    }
    return
  }
  if (isEmpty(label)) gaps.push({ where, key: '(empty)', kind: `${kind} EMPTY`, authored })
  else if (isHalf(label)) gaps.push({ where, key: '(half)', kind: `${kind} HALF-translated`, authored })
}

function walkFields(fields: any[], scope: string, prefix: string[]): void {
  for (const f of fields ?? []) {
    if (!f || typeof f !== 'object') continue

    // Not every plain-string label is a gap:
    //  - a `ui` field renders a custom component *in place of* the standard
    //    label + input, so its label is never displayed (`rbacFieldsNote`,
    //    `locationPicker`);
    //  - a `hidden` field is not rendered at all (`emailVerificationToken`,
    //    `emailVerificationExpires`).
    if (f.type === 'ui' || f.admin?.hidden === true) continue

    const name: string | undefined = f.name
    const p = name ? [...prefix, name] : prefix
    const at = `${scope}.${p.join('.') || '(root)'}`

    switch (f.type) {
      case 'tabs':
        for (const tab of f.tabs ?? []) {
          checkLabel(`${at}[tab:${tab.name ?? '?'}]`, tab.label, 'tab label', true)
          walkFields(tab.fields ?? [], scope, p)
        }
        break
      case 'row':
        // Layout-only: Payload's RowFieldComponent reads only `admin.className`,
        // `admin.style` and `fields` — never `field.label`. An absent label here
        // is correct, not a gap.
        walkFields(f.fields ?? [], scope, p)
        break
      case 'collapsible':
        checkLabel(at, f.label, 'collapsible label', name ? isAuthored(scope, p.join('.')) : true)
        walkFields(f.fields ?? [], scope, p)
        break
      case 'group':
        checkLabel(at, f.label, 'group label', name ? isAuthored(scope, p.join('.')) : true)
        walkFields(f.fields ?? [], scope, p)
        break
      case 'array':
        checkLabel(at, f.label, 'array label', name ? isAuthored(scope, p.join('.')) : true)
        walkFields(f.fields ?? [], scope, [...p, '[]'])
        break
      case 'blocks':
        checkLabel(at, f.label, 'blocks label', name ? isAuthored(scope, p.join('.')) : true)
        for (const block of f.blocks ?? []) {
          checkLabel(
            `${at}[block:${block.slug ?? '?'}]`,
            block.labels?.singular ?? block.label,
            'block label',
            true,
          )
          walkFields(block.fields ?? [], scope, [...p, `[](${block.slug})`])
        }
        break
      default:
        if (!name) break
        if (f.label !== undefined) labelledFieldCount++
        const authored = isAuthored(scope, p.join('.'))
        checkLabel(at, f.label, 'label', authored)
        checkLabel(`${at} (description)`, f.admin?.description, 'description', authored)
        if (Array.isArray(f.options)) {
          for (const o of f.options) {
            if (!o || typeof o !== 'object') continue
            checkLabel(`${at}.${o.value}`, o.label, 'option label', authored)
          }
        }
    }
  }
}

for (const collection of config.collections) {
  scopeCount++
  if (collection.labels) {
    checkLabel(collection.slug, collection.labels.singular, 'collection singular', true)
    checkLabel(collection.slug, collection.labels.plural, 'collection plural', true)
  } else {
    gaps.push({ where: collection.slug, key: '(none)', kind: 'collection labels MISSING', authored: true })
  }
  // A missing nav group is normal for collections hidden from the nav.
  if (collection.admin?.group !== undefined) {
    checkLabel(collection.slug, collection.admin.group, 'admin.group', true)
  }
  walkFields(collection.fields ?? [], collection.slug, [])
}

for (const global of config.globals ?? []) {
  scopeCount++
  checkLabel(`global:${global.slug}`, global.label, 'global label', true)
  if (global.admin?.group !== undefined) {
    checkLabel(`global:${global.slug}`, global.admin.group, 'admin.group', true)
  }
  walkFields(global.fields ?? [], `global:${global.slug}`, [])
}

// ---------------------------------------------------------------------------
// Part C — ar identical to en (informational)
// ---------------------------------------------------------------------------
const identical: string[] = []
for (const key of enKeys) {
  const en = cat.en[key]
  const ar = cat.ar[key]
  if (typeof en !== 'string' || typeof ar !== 'string') continue
  if (en.trim().length === 0) continue
  if (en.trim() === ar.trim()) identical.push(key)
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
const scopeSlugs = new Set([
  ...config.collections.map((c: any) => c.slug),
  ...(config.globals ?? []).map((g: any) => g.slug),
])
const coveredSlugs = new Set(
  [...enKeys].map((k) => k.match(/^collections\.([^.]+)\./)?.[1]).filter(Boolean) as string[],
)
const uncovered = [...scopeSlugs].filter((s) => !coveredSlugs.has(s as string))

console.log(`scopes walked                : ${scopeCount} (${config.collections.length} collections + ${(config.globals ?? []).length} globals)`)
console.log(`label accessors found        : ${accessorCount} (${enKeys.size} catalogue keys)`)
console.log(`dynamic (uncheckable)        : ${dynamicAccessors.length}`)
console.log(`labelled fields in config    : ${labelledFieldCount}`)
console.log(`built-in plain labels skipped: ${builtinPlainLabels} (Payload auto-labels, not project fields)`)
console.log(`catalogue keys               : en ${enKeys.size} / ar ${arKeys.size}`)
console.log(`scopes with NO catalogue keys: ${uncovered.length}${uncovered.length ? ` -> ${uncovered.join(', ')}` : ''}`)
console.log(`ar identical to en (info)    : ${identical.length}`)

let failed = false

if (dynamicAccessors.length) {
  console.log(`\nNOTE — ${dynamicAccessors.length} accessor(s) use a non-literal slug; not statically checkable:`)
  for (const d of [...new Set(dynamicAccessors)].slice(0, 10)) console.log(`  · ${d}`)
}

if (accessorGaps.length) {
  failed = true
  const byKey = new Map<string, Gap>()
  for (const g of accessorGaps) if (!byKey.has(g.key)) byKey.set(g.key, g)
  console.log(`\nPART A FAIL — ${byKey.size} accessor key(s) resolve to nothing:`)
  for (const g of byKey.values()) console.log(`  ✗ ${g.key}  [${g.kind}]  (e.g. ${g.where})`)
} else {
  console.log('\nPART A PASS — every labels[...] accessor resolves in both locales.')
}

if (emptyValues.length) {
  failed = true
  console.log(`\nPART A2 FAIL — ${emptyValues.length} catalogue key(s) hold a blank value:`)
  for (const e of emptyValues.slice(0, 30)) console.log(`  ✗ ${e}`)
} else {
  console.log('PART A2 PASS — no blank catalogue values.')
}

// Group Part B findings by scope so the list is actionable.
const groupByScope = (list: Gap[]): Map<string, Gap[]> => {
  const map = new Map<string, Gap[]>()
  for (const g of list) {
    const scope = g.where.includes('.') ? g.where.split('.')[0] : g.where
    if (!map.has(scope)) map.set(scope, [])
    map.get(scope)!.push(g)
  }
  return map
}

/**
 * Accepted gaps — real English-only labels we have deliberately decided *not* to
 * translate. Encoded here so this stays usable as a CI signal: it fails on NEW
 * gaps, not on these. Revisit if the product decision changes.
 *
 * Confirmed out of scope by the project owner:
 *  - the currency picker — its labels are DATA (`<code> — <name>` built from
 *    `src/data/currencies.ts`), not copy, and currency *symbols* must not be
 *    translated at all;
 *  - `plugin-ai-instructions` — third-party (`payloadAiPlugin`,
 *    `@ai-stack/payloadcms`), not our copy.
 *
 * Also accepted, because they are not ours to translate: `payload-*` internals.
 */
const ACCEPTED_SCOPES = new Set(['plugin-ai-instructions'])
const ACCEPTED_PATH =
  /currency\.(defaultCountry|defaultCurrencyCode|defaultCurrencyName|defaultCurrencySymbol)/

const isAccepted = (g: Gap): boolean => {
  const scope = g.where.includes('.') ? g.where.split('.')[0] : g.where
  return scope.startsWith('payload-') || ACCEPTED_SCOPES.has(scope) || ACCEPTED_PATH.test(g.where)
}

const accepted = gaps.filter(isAccepted)
const actionable = gaps.filter((g) => !isAccepted(g))
const byScope = groupByScope(actionable)

if (actionable.length) {
  failed = true
  console.log(
    `\nPART B FAIL — ${actionable.length} project-authored label(s) are not localized, across ${byScope.size} scope(s).`,
  )
  console.log('  These render the SAME English text in both locales.\n')
  for (const [scope, list] of [...byScope.entries()].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`  ${scope}  (${list.length})`)
    for (const g of list.slice(0, 12)) console.log(`     · ${g.where}  ${g.key}  [${g.kind}]`)
    if (list.length > 12) console.log(`     … ${list.length - 12} more`)
  }
} else {
  console.log('\nPART B PASS — no actionable gap.')
}

if (accepted.length) {
  const byAccepted = groupByScope(accepted)
  console.log(`\nPART B (accepted, informational) — ${accepted.length} label(s) left English on purpose:`)
  for (const [scope, list] of [...byAccepted.entries()].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`  ${scope}  (${list.length})`)
  }
  console.log('  → see ACCEPTED_SCOPES / ACCEPTED_PATH in this file for the rationale.')
}

if (identical.length) {
  console.log(`\nPART C (informational) — ${identical.length} value(s) where ar === en.`)
  for (const k of identical.slice(0, 15)) console.log(`  · ${k} = ${JSON.stringify(cat.en[k])}`)
  if (identical.length > 15) console.log(`  … ${identical.length - 15} more`)
}

console.log('\n' + '='.repeat(72))
if (failed) {
  console.log('FAIL — admin label coverage has real gaps (see above).')
  process.exit(1)
}
console.log('PASS — every collection/global label is localized.')
