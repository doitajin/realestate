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

/**
 * Config-side sources outside the two scanned directories.
 *
 * `src/lib/reviewFields.ts` renders one field group into three collections, so
 * its copy has to live in the catalogue per scope and its `name:` literals count
 * as authored fields. `src/payload.config.ts` holds the label backfill hook.
 *
 * Declared up here because `allAuthoredNames` below needs it.
 */
const INLINE_EXTRA_SOURCES = ['src/payload.config.ts', 'src/lib/reviewFields.ts']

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
 * Every `name: '…'` declared anywhere in config-side source, including shared
 * field factories. `ratingSummary` is built by `src/lib/reviewFields.ts` and
 * rendered into three collections, so its leaf names never appear in the owning
 * collection file — checking only that file classified the whole group as a
 * Payload built-in and skipped it. Verified: deleting
 * `collections.properties.fields.ratingSummary.average` did NOT fail this gate
 * before this set existed.
 */
const allAuthoredNames = new Set<string>()
for (const rel of [...SOURCE_FILES.map((f) => path.relative(ROOT, f)), ...INLINE_EXTRA_SOURCES]) {
  const abs = path.join(ROOT, rel)
  if (!fs.existsSync(abs)) continue
  const src = fs.readFileSync(abs, 'utf8')
  for (const m of src.matchAll(/name:\s*['"]([^'"]+)['"]/g)) allAuthoredNames.add(m[1])
}

/**
 * Payload's own auth sub-trees. Their leaf names (`expiresAt`, `token`, …) are
 * generic enough to collide with project field names, so the global fallback in
 * `isAuthored` must not treat them as authored. Measured: `users.sessions.[].expiresAt`
 * was reported as a gap purely because some collection declares `name: 'expiresAt'`.
 */
const PAYLOAD_BUILTIN_SEGMENTS = new Set([
  'sessions',
  'emailVerificationToken',
  'emailVerificationExpires',
  'resetPasswordToken',
  'resetPasswordExpiration',
  'loginAttempts',
  'lockUntil',
])

/**
 * True when the project actually declares this field (so a plain-string label
 * is a real gap rather than a Payload built-in).
 */
function isAuthored(scope: string, fieldPath: string): boolean {
  const slug = scope.replace(/^global:/, '')
  const file = slugToFile.get(slug)
  const leaf = fieldPath.split('.').pop()?.replace(/\[\].*$/, '') ?? ''

  const segments = fieldPath.split('.').map((s) => s.replace(/\[\]$/, ''))
  if (segments.some((s) => PAYLOAD_BUILTIN_SEGMENTS.has(s))) return false

  if (file && (fileFieldNames.get(file)?.has(leaf) ?? false)) return true
  // Factory-produced: the name lives in a shared field-builder, not this file.
  return allAuthoredNames.has(leaf)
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
// Part D — no inline `{ en, ar }` literal in config source
// ---------------------------------------------------------------------------
/**
 * An inline bilingual literal looks harmless but bypasses the single source of
 * truth three times over: the catalogue cannot see it, `applyCatalogLabels()`
 * only patches *plain-string* labels so it skips it, and Part A above only
 * inspects `labels['<slug>'].…` accessors so it never checks it. The copy then
 * exists twice and drifts silently — `SeoSettings.ts` shipped three Arabic
 * values that disagreed with the catalogue before they were reconciled.
 *
 * Deliberate exceptions live in `INLINE_ALLOWED`: a file may only be listed
 * there with a reason, so an exception is a decision rather than an oversight.
 * It is **empty on purpose** — the scan covers config source only, and every
 * config file now reads the catalogue. Admin *client* components
 * (`src/components/admin/**`) are out of scope because Payload's client
 * translation filter strips custom keys, so they must carry a local table; those
 * tables live in the shared `src/lib/adminI18n.ts`, and no component declares a
 * private one any more.
 */
const INLINE_ALLOWED: Record<string, string> = {}

/**
 * `en:` preceded by a non-identifier char, so `token:` / `open:` do not match.
 *
 * Deliberately **not** `/g`: `String.prototype.match` with a global regex returns
 * bare strings with no `.index`, which silently made the same-line check below a
 * no-op and the whole part pass vacuously. Verified by injecting a literal.
 */
const EN_LITERAL = /(?<![A-Za-z0-9_$])['"]?en['"]?\s*:\s*['"]/
const AR_LITERAL = /(?<![A-Za-z0-9_$])['"]?ar['"]?\s*:\s*['"]/

const inlineGaps: string[] = []
const inlineFiles = [
  ...SOURCE_FILES.map((f) => path.relative(ROOT, f).split(path.sep).join('/')),
  ...INLINE_EXTRA_SOURCES,
]

for (const rel of inlineFiles) {
  if (INLINE_ALLOWED[rel]) continue
  const abs = path.join(ROOT, rel)
  if (!fs.existsSync(abs)) continue
  const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/)

  lines.forEach((line, i) => {
    const en = line.match(EN_LITERAL)
    if (!en || en.index === undefined) return

    // Require an `ar` on the same line after the `en`, or on the next two lines —
    // an `en`/`ar` pair spans 2–3 lines in every occurrence in this codebase.
    const sameLine = AR_LITERAL.test(line.slice(en.index + en[0].length))
    const nextLines = lines.slice(i + 1, i + 3).some((l) => AR_LITERAL.test(l))
    if (!sameLine && !nextLines) return

    inlineGaps.push(`${rel}:${i + 1} — ${line.trim().slice(0, 70)}`)
  })
}

// ---------------------------------------------------------------------------
// Part D2 — no locale-gated `? '…' : '…'` ternary anywhere under `src/`
// ---------------------------------------------------------------------------
/**
 * The same bug as Part D, written as a ternary instead of an object literal:
 *
 *     req.locale === 'ar' ? 'يُسمح فقط بملفات الصور…' : 'Only image files…'
 *
 * Part D is blind to this shape, and `src/lib/uploadConstraints.ts` was hiding
 * four of them across two sentences — the copy existed twice per language and
 * had already drifted (the English branch listed `SVG`, the Arabic one did not).
 *
 * Unlike Part D, this scan covers the whole source tree, and that is safe
 * because the signature is narrow: a ternary that both (a) tests a locale on the
 * left of the `?` and (b) yields two quoted strings is bilingual copy. A ternary
 * that merely picks a locale **code** (`? 'ar' : 'en'`, `? 'ar-OM' : 'en-OM'`) is
 * excluded by `LOCALE_CODE`. Ordinary string ternaries (`active ? 'btn-primary'
 * : 'btn-ghost'`) never pass the locale test.
 *
 * The one non-copy shape this still catches is a locale-gated **technical
 * token**, e.g. `locale === 'ar' ? 'rtl' : 'ltr'`. There are none in the tree
 * today; if one appears, add the file to `TERNARY_ALLOWED` with a reason rather
 * than weakening the rule for everyone.
 */
const TERNARY_ALLOWED: Record<string, string> = {}

const LOCALE_WORD = /\b(?:locale|lang|language|preferredLanguage|i18n)\b/
const LOCALE_VALUE = /['"](?:ar|en)['"]/
/** `? '…' : '…'` — either quote style, captured so `LOCALE_CODE` can inspect both. */
const STRING_TERNARY = /\?\s*(['"])(.*?)\1\s*:\s*(['"])(.*?)\3/
/** A locale *code*: `ar`, `en`, `ar-OM`, `en-US`. Not copy. */
const LOCALE_CODE = /^(?:en|ar)(?:-[A-Za-z]{2,4})?$/

const ternaryGaps: string[] = []

function walkSources(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next') continue
      out.push(...walkSources(abs))
    } else if (/\.tsx?$/.test(entry.name)) {
      out.push(abs)
    }
  }
  return out
}

for (const abs of walkSources(path.join(ROOT, 'src'))) {
  const rel = path.relative(ROOT, abs).split(path.sep).join('/')
  if (TERNARY_ALLOWED[rel]) continue
  const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/)

  lines.forEach((line, i) => {
    const q = line.indexOf('?')
    if (q < 0) return

    // The locale test must sit to the LEFT of the `?` — otherwise a ternary
    // whose *branches* mention a locale would qualify.
    const head = line.slice(0, q)
    if (!LOCALE_WORD.test(head) || !LOCALE_VALUE.test(head)) return

    const m = line.slice(q).match(STRING_TERNARY)
    if (!m) return
    if (LOCALE_CODE.test(m[2]) && LOCALE_CODE.test(m[4])) return

    ternaryGaps.push(`${rel}:${i + 1} — ${line.trim().slice(0, 70)}`)
  })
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
console.log(`inline {en,ar} literals      : ${inlineGaps.length}`)
console.log(`bilingual string ternaries   : ${ternaryGaps.length}`)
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

if (inlineGaps.length) {
  failed = true
  console.log(`\nPART D FAIL — ${inlineGaps.length} inline {en,ar} literal(s) in config source:`)
  for (const g of inlineGaps) console.log(`  ✗ ${g}`)
  console.log('  → move the copy into the catalogue and read it via `labels[...]`;')
  console.log('    see `collections.seo-settings.descriptions.*` for the shape.')
} else {
  console.log('PART D PASS — no inline {en,ar} literals in config source.')
}

if (ternaryGaps.length) {
  failed = true
  console.log(`\nPART D2 FAIL — ${ternaryGaps.length} locale-gated string ternary/ternaries under src/:`)
  for (const g of ternaryGaps) console.log(`  ✗ ${g}`)
  console.log('  → resolve the copy instead: `t(...)` in a component, `pickLocalized(...)`')
  console.log('    on the server, or a key in the relevant label table.')
} else {
  console.log('PART D2 PASS — no locale-gated string ternaries under src/.')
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
