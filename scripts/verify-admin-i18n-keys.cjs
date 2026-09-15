/* Static key gate for admin-panel and dashboard translations.
 *
 * Catches the failure mode a type-checker cannot: a `t('…')` call whose key is
 * absent from a catalog. Payload logs "key not found" and returns the key
 * itself, and next-intl renders the raw path — either way a typo shows the
 * literal dotted key in the UI, usually in only one language.
 *
 * Two homes, because Payload's client filter makes one impossible:
 *   admin.*        -> src/lib/adminI18n.ts   (ADMIN_LABELS table, {{var}})
 *                     NOT the Payload catalog: `getTranslationsByContext(lang,
 *                     'client')` strips every key outside Payload's own
 *                     `clientTranslationKeys` whitelist.
 *   everything else-> messages/{en,ar}.json  (nested, ICU {var})
 *
 * Usage: node scripts/verify-admin-i18n-keys.cjs
 * Exit 1 on any missing key or en/ar mismatch.
 */
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const MESSAGE_CATALOGS = { en: 'messages/en.json', ar: 'messages/ar.json' }
const ADMIN_LABELS_FILE = 'src/lib/adminI18n.ts'

const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'))
const messages = { en: readJson(MESSAGE_CATALOGS.en), ar: readJson(MESSAGE_CATALOGS.ar) }

function flatten(obj, prefix = '', out = new Set()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out)
    else out.add(key)
  }
  return out
}
const flatMessages = { en: flatten(messages.en), ar: flatten(messages.ar) }

// --- parse the ADMIN_LABELS table out of the TS module ----------------------
const labelsSrc = fs.readFileSync(path.join(ROOT, ADMIN_LABELS_FILE), 'utf8')

/** Pull `'admin.x':` keys from the object literal starting at `marker`. */
function keysAfter(marker) {
  const start = labelsSrc.indexOf(marker)
  if (start === -1) throw new Error(`${ADMIN_LABELS_FILE}: marker not found -> ${marker}`)
  // Scan to the matching close brace of the object literal.
  const open = labelsSrc.indexOf('{', start)
  let depth = 0
  let end = open
  for (let i = open; i < labelsSrc.length; i++) {
    const c = labelsSrc[i]
    if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) {
        end = i
        break
      }
    }
  }
  const body = labelsSrc.slice(open, end)
  return new Set([...body.matchAll(/'((?:admin)\.[^']+)'\s*:/g)].map((m) => m[1]))
}

const adminEn = keysAfter('const EN = {')
const adminAr = keysAfter('const AR: Record<keyof typeof EN, string> = {')

// --- walk source ------------------------------------------------------------
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full)
  }
  return out
}

const files = walk(path.join(ROOT, 'src'))
const problems = []
const used = { admin: new Set(), messages: new Set() }
let callSites = 0

for (const file of files) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/')
  const src = fs.readFileSync(file, 'utf8')

  // Map local variable -> namespace. `useAdminT()` yields fully-qualified keys.
  const bindings = new Map()
  for (const m of src.matchAll(/const\s+(\w+)\s*=\s*useTranslations\(\s*'([^']+)'\s*\)/g)) {
    bindings.set(m[1], m[2])
  }
  for (const m of src.matchAll(/const\s+(\w+)\s*=\s*useAdminT\(\)/g)) {
    bindings.set(m[1], '')
  }
  if (bindings.size === 0) continue

  for (const [varName, ns] of bindings) {
    const callRe = new RegExp(`\\b${varName}\\(\\s*'([^']+)'`, 'g')
    for (const m of src.matchAll(callRe)) {
      callSites++
      const raw = m[1]

      if (ns === '') {
        if (!raw.startsWith('admin.')) continue
        used.admin.add(raw)
        if (!adminEn.has(raw)) problems.push(`${rel}: t('${raw}') missing from ADMIN_LABELS.en`)
        if (!adminAr.has(raw)) problems.push(`${rel}: t('${raw}') missing from ADMIN_LABELS.ar`)
        continue
      }

      // next-intl resolves every key relative to the namespace returned by
      // `useTranslations(ns)`, and our keys legitimately contain dots of their
      // own (`t('groups.overview')` under `dashboard` is
      // `dashboard.groups.overview`). So ALWAYS prefix.
      const qualified = `${ns}.${raw}`
      used.messages.add(qualified)
      for (const loc of ['en', 'ar']) {
        if (!flatMessages[loc].has(qualified)) {
          problems.push(`${rel}: t('${raw}') -> '${qualified}' missing from ${MESSAGE_CATALOGS[loc]}`)
        }
      }
    }
  }
}

// --- en/ar parity -----------------------------------------------------------
for (const key of adminEn) if (!adminAr.has(key)) problems.push(`ADMIN_LABELS: '${key}' in en but not ar`)
for (const key of adminAr) if (!adminEn.has(key)) problems.push(`ADMIN_LABELS: '${key}' in ar but not en`)
for (const key of flatMessages.en) if (!flatMessages.ar.has(key)) problems.push(`messages: '${key}' in en but not ar`)
for (const key of flatMessages.ar) if (!flatMessages.en.has(key)) problems.push(`messages: '${key}' in en but not en`)

// --- guard against regressing to the Payload catalog ------------------------
const adminCatalog = readJson('src/i18n/collections.en.json')
const strays = Object.keys(adminCatalog).filter((k) => k.startsWith('admin.'))
if (strays.length) {
  problems.push(
    `src/i18n/collections.en.json: ${strays.length} admin.* key(s) present — these are stripped ` +
      `by Payload's client filter and will never render. Move them to ADMIN_LABELS.`,
  )
}

// --- report -----------------------------------------------------------------
console.log(`files scanned            : ${files.length}`)
console.log(`translation call sites   : ${callSites}`)
console.log(`admin keys declared      : en ${adminEn.size} / ar ${adminAr.size}`)
console.log(`admin keys used          : ${used.admin.size}`)
console.log(`distinct message keys    : ${used.messages.size} used`)
console.log(`messages catalog parity  : en ${flatMessages.en.size} / ar ${flatMessages.ar.size}`)

if (problems.length) {
  console.log(`\nFAIL — ${problems.length} problem(s):`)
  for (const p of problems) console.log(`  ✗ ${p}`)
  process.exit(1)
}
console.log('\nPASS — every used key resolves in both locales; en/ar parity holds.')
