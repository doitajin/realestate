import 'dotenv/config'
import configPromise from '../src/payload.config'

/**
 * Localization flag auditor — the inverse of `verify-locale-parity.ts`.
 *
 * Parity answers "is the data translated for the fields we flagged?". This
 * answers the prior question: "did we flag the right fields at all?" It boots
 * the real Payload config and walks **every** collection and global, reporting
 * text-bearing fields that are not `localized: true`.
 *
 * Field types that carry human-readable content (`text`, `textarea`, `richText`)
 * are the target. Identifier-shaped fields (`reference`, `slug`, phone, email,
 * URL, IBAN, licence numbers) are intentionally locale-independent and are
 * tagged `[id]` so they can be skimmed past rather than triaged every run.
 *
 * `json`/`code` fields are reported as `[json]` — they cannot hold a localized
 * value at all without a schema redesign.
 *
 * Usage:
 *   npx tsx scripts/audit-localized-flags.ts
 *   npx tsx scripts/audit-localized-flags.ts --collection=properties
 *   npx tsx scripts/audit-localized-flags.ts --content-only   # hide [id]/[json]
 *   npx tsx scripts/audit-localized-flags.ts --triage         # split content bucket by verdict
 */

const TEXT_TYPES = new Set(['text', 'textarea', 'richText'])

/** Names that are identifiers / machine values, not translatable copy. */
const IDENTIFIER_PATTERN =
  /(^|\.)(slug|reference|ref|phone|mobile|whatsapp|email|website|url|link|iban|swift|vat|cr|licenseNumber|licenceNumber|license|escrowAccountNumber|mohupRegistrationNumber|developerLicenseNumber|accountNumber|code|key|token|apiKey|secret|handle|username|filename|mimeType|currency|countryCode|iso|lat|lng|latitude|longitude|zoom|order|sortOrder|color|hex|icon|type|status|kind|category)$/i

type Row = {
  scope: string
  path: string
  type: string
  required: boolean
  tag: '' | '[id]' | '[json]'
  verdict: Verdict
}

/**
 * Verdicts for the `''` (content) bucket. The identifier pattern above is
 * deliberately loose, so a field named e.g. `salt` or `theme.primary` lands in
 * the content bucket. This second pass separates "we forgot a flag" from "this
 * must never be localized", so the actionable list stays short enough to act on.
 *
 *  SECRET       — credentials / crypto / design tokens. Localizing duplicates
 *                 them per locale, or worse, breaks lookups. Never touch.
 *  MACHINE      — payload internals, audit trails, machine formats, row ids.
 *  IDENTITY     — locale-independent business identity: registry numbers,
 *                 match keys, brand names. Same string in every language.
 *  ADMIN-ONLY   — genuine prose, but only ever rendered inside the admin panel.
 *                 Translating is correct but low value.
 *  TRANSLATABLE — real user-facing copy that should be bilingual. The gap list.
 */
type Verdict = 'SECRET' | 'MACHINE' | 'IDENTITY' | 'ADMIN-ONLY' | 'TRANSLATABLE'

const SECRET_LEAVES = new Set([
  'secretAccessKey', 'accessKeyId', 'aiApiKey', 'googleMapsApiKey', 'maplibreStyleUrl',
  'mfaSecret', 'salt', 'hash', 'emailVerificationToken', 'resetPasswordToken',
  'apiKey', 'password', 'secret', 'accessKey', 'privateKey',
])

/** Whole subtrees that are configuration, not copy. */
const SECRET_PREFIXES = ['storage.', 'theme.', 'maps.', 'currency.', 'ai.aiApiKey']

/** Scopes that are Payload internals or append-only machine audit trails. */
const MACHINE_SCOPES = new Set([
  'payload-kv', 'payload-preferences', 'payload-migrations', 'payload-locked-documents',
  'plugin-ai-instructions', 'audit-logs', 'consent-logs', 'ai-usage',
])

const MACHINE_LEAVES = new Set([
  'id', 'policyVersion', 'privacyPolicyVersion', 'userAgent', 'ipAddress', 'ip',
  'resource', 'resourceId', 'oldValue', 'newValue', 'dataCategories',
  'notificationMethod', 'sampleData', 'distribution', 'link', 'provider',
  'duration', 'videoUrl', 'tourUrl', 'thumbnailURL', 'url', 'filename', 'mimeType',
  'prefix', 'platform', 'icon', 'code', 'robots', 'day', 'from', 'to', 'separator',
  'styleUrl', 'value',
])

/** Registry / identity values — identical in every language by definition. */
const IDENTITY_LEAVES = new Set([
  'externalReference', 'internalTitle', 'titleDeedReference', 'municipalityReference',
  'propertyRegistrationNumber', 'ownerReference', 'plotNumber', 'zoning', 'architect',
  'tower', 'buildingBlock', 'escrowBank', 'expectedCompletionDate', 'reference',
  'companyCrNumber', 'dpoPhone', 'companyName', 'virtualTourUrl', 'regulatorReference',
])

/** Real prose, admin-panel-only surfaces. Keyed by `scope.relativePath`. */
const ADMIN_ONLY_PATHS = new Set([
  'properties.internalNotes',
  'properties.rejectionReason',
  'reviews.moderationNote',
  'properties.statusHistory.[].reason',
  'properties.utilities.[].details',
  // Compliance / DSAR records. Written by staff, reviewed in the admin panel,
  // never rendered on the public site.
  'breach-logs.description',
  'breach-logs.riskAssessment',
  'breach-logs.containmentActions',
  'data-subject-requests.details',
  'data-subject-requests.outcome',
  'notification-templates.variables.[].description',
])

/**
 * Paths that are locale-independent by *author* or by *format* rather than by
 * field shape, so the leaf-name heuristics above cannot classify them. Verdict
 * `IDENTITY` — "must never be localized" — which is what the bucket means.
 *
 *   • `enquiries.message` — free text the customer typed into the contact form,
 *     not CMS copy. Localizing it was wrong in *both* directions: an Arabic
 *     submission leaves the `en` row empty (the default locale then renders
 *     blank) and an English one leaves `ar` empty. Un-localized by
 *     `src/migrations/20260924_140000_unlocalize_identity_fields.ts`.
 *   • `site-settings.ai.model` — a provider model id (`gemini-2.0-flash`), a
 *     machine value. `ai.aiApiKey` is already covered by `SECRET_PREFIXES`, but
 *     `model` is not a secret, so it needs naming here.
 */
const NON_COPY_PATHS = new Set(['enquiries.message', 'global:site-settings.ai.model'])

function verdictFor(scope: string, path: string, type: string): Verdict {
  if (type === 'json' || type === 'code') return 'MACHINE'
  const leaf = (path.split('.').pop() ?? '').replace(/\[\]$/, '')

  if (SECRET_LEAVES.has(leaf)) return 'SECRET'
  if (SECRET_PREFIXES.some((p) => path.startsWith(p))) return 'SECRET'
  if (MACHINE_SCOPES.has(scope)) return 'MACHINE'
  if (MACHINE_LEAVES.has(leaf)) return 'MACHINE'
  if (ADMIN_ONLY_PATHS.has(`${scope}.${path}`)) return 'ADMIN-ONLY'
  if (NON_COPY_PATHS.has(`${scope}.${path}`)) return 'IDENTITY'
  // `properties.address.*` are match keys in `src/lib/propertyPreferenceMatch.ts`
  // — localizing them silently breaks preference matching.
  if (scope === 'properties' && path.startsWith('address.')) return 'IDENTITY'
  if (IDENTITY_LEAVES.has(leaf)) return 'IDENTITY'
  return 'TRANSLATABLE'
}

const only = process.argv.find((a) => a.startsWith('--collection='))?.split('=')[1]
const contentOnly = process.argv.includes('--content-only')
const triage = process.argv.includes('--triage')

const rows: Row[] = []

function tagFor(path: string, type: string): Row['tag'] {
  if (type === 'json' || type === 'code') return '[json]'
  const leaf = path.split('.').pop() ?? ''
  // Strip the `[]` array marker so `milestones[].title` tests `title`.
  const bare = leaf.replace(/\[\]$/, '')
  return IDENTIFIER_PATTERN.test(bare) ? '[id]' : ''
}

function walk(
  fields: any[],
  scope: string,
  prefix: string[],
  insideLocalizedParent = false,
): void {
  for (const f of fields ?? []) {
    if (!f || typeof f !== 'object') continue
    const name: string | undefined = f.name
    const path = name ? [...prefix, name] : prefix
    const dotted = path.join('.')

    // A localized parent already covers everything nested inside it.
    const localizedHere = f.localized === true || insideLocalizedParent

    switch (f.type) {
      case 'tabs':
        for (const tab of f.tabs ?? []) walk(tab.fields ?? [], scope, prefix, localizedHere)
        break
      case 'row':
      case 'collapsible':
        walk(f.fields ?? [], scope, prefix, localizedHere)
        break
      case 'group':
        walk(f.fields ?? [], scope, path, localizedHere)
        break
      case 'array':
        walk(f.fields ?? [], scope, [...path, '[]'], localizedHere)
        if (Array.isArray(f.blocks)) {
          for (const block of f.blocks) walk(block.fields ?? [], scope, [...path, `[]${block.slug ? `(${block.slug})` : ''}`], localizedHere)
        }
        break
      case 'blocks':
        for (const block of f.blocks ?? []) {
          walk(block.fields ?? [], scope, [...path, `[]${block.slug ? `(${block.slug})` : ''}`], localizedHere)
        }
        break
      default:
        if (!name) break
        if (TEXT_TYPES.has(f.type) || f.type === 'json' || f.type === 'code') {
          if (f.localized === true) break // already covered
          const tag = tagFor(dotted, f.type)
          if (contentOnly && tag !== '') break
          rows.push({
            scope,
            path: dotted,
            type: f.type,
            required: f.required === true,
            tag,
            verdict: verdictFor(scope, dotted, f.type),
          })
        }
    }
  }
}

// ---------------------------------------------------------------------------
// `src/payload.config.ts` default-exports a **Promise** (Payload 3 `buildConfig`).
// Reading `.collections` off the un-awaited export yields `undefined`, and
// `?? []` then iterates zero times — producing a silent "0 findings, all clear".
// Await it, and assert the walk actually saw a config, so this can never
// regress into a false pass again.
const config: any = await Promise.resolve(configPromise as any)

if (!Array.isArray(config.collections) || config.collections.length === 0) {
  console.error('FATAL: resolved config has no collections — refusing to report a false pass.')
  process.exit(2)
}

const auditScope = { collections: config.collections as any[], globals: (config.globals ?? []) as any[] }

for (const collection of auditScope.collections) {
  if (only && collection.slug !== only) continue
  walk(collection.fields ?? [], collection.slug, [])
}

for (const global of auditScope.globals) {
  if (only && global.slug !== only) continue
  walk(global.fields ?? [], `global:${global.slug}`, [])
}

const scopesWalked = auditScope.collections.length + auditScope.globals.length
if (scopesWalked === 0) {
  console.error(`FATAL: no scope matched --collection=${only}. Nothing was audited.`)
  process.exit(2)
}

const byScope = new Map<string, Row[]>()
for (const row of rows) {
  if (!byScope.has(row.scope)) byScope.set(row.scope, [])
  byScope.get(row.scope)!.push(row)
}

let contentCount = 0
let identifierCount = 0
let jsonCount = 0
let requiredContentCount = 0

for (const [scope, list] of [...byScope.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const content = list.filter((r) => r.tag === '')
  const ids = list.filter((r) => r.tag === '[id]')
  const jsons = list.filter((r) => r.tag === '[json]')
  contentCount += content.length
  identifierCount += ids.length
  jsonCount += jsons.length
  requiredContentCount += content.filter((r) => r.required).length

  if (list.length === 0) continue
  console.log(`\n${scope}  (${content.length} content, ${ids.length} id, ${jsons.length} json)`)
  for (const r of [...content, ...ids, ...jsons]) {
    const flag = r.required ? 'required' : '        '
    console.log(`   ${r.tag.padEnd(6)} ${flag}  ${r.path}  <${r.type}>`)
  }
}

console.log('\n' + '='.repeat(72))
console.log(`collections + globals walked : ${scopesWalked}`)
console.log(`scopes with findings         : ${byScope.size}`)
console.log(`CONTENT fields not localized : ${contentCount}   (of which required: ${requiredContentCount})`)
console.log(`identifier fields (fine)     : ${identifierCount}`)
console.log(`json/code (cannot localize)  : ${jsonCount}`)

// ---------------------------------------------------------------------------
// Triage — split the content bucket into actionable vs. must-not-touch.
if (triage) {
  const byVerdict = new Map<Verdict, Row[]>()
  for (const row of rows) {
    // Only the `''` content bucket is ambiguous. `[id]` and `[json]` rows are
    // already classified by the tag pass and must not be re-triaged here.
    if (row.tag !== '') continue
    if (!byVerdict.has(row.verdict)) byVerdict.set(row.verdict, [])
    byVerdict.get(row.verdict)!.push(row)
  }

  const order: Verdict[] = ['TRANSLATABLE', 'ADMIN-ONLY', 'IDENTITY', 'MACHINE', 'SECRET']

  console.log('\n' + '='.repeat(72))
  console.log('TRIAGE — every text-bearing unlocalized field, by verdict')
  console.log('='.repeat(72))
  for (const verdict of order) {
    const list = byVerdict.get(verdict) ?? []
    console.log(`\n${verdict}  (${list.length})`)
    if (verdict !== 'TRANSLATABLE' && verdict !== 'ADMIN-ONLY') {
      console.log('   (not listed — no action expected)')
      continue
    }
    const grouped = new Map<string, Row[]>()
    for (const row of list) {
      if (!grouped.has(row.scope)) grouped.set(row.scope, [])
      grouped.get(row.scope)!.push(row)
    }
    for (const [scope, scopeRows] of [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      for (const r of scopeRows) {
        console.log(`   ${r.required ? 'required' : '        '}  ${scope}.${r.path}  <${r.type}>`)
      }
    }
  }

  console.log('\n' + '-'.repeat(72))
  for (const verdict of order) {
    console.log(`   ${verdict.padEnd(13)} ${String((byVerdict.get(verdict) ?? []).length).padStart(3)}`)
  }
}
