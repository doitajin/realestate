/**
 * Static check: every `labels['<slug>'].…` reference used in the collection
 * configs must exist in the i18n catalogue, and every referenced value must be
 * a complete `{ en, ar }` pair.
 *
 * This is the fast, database-free counterpart to `verify-collection-labels.ts`
 * (which boots the full Payload runtime). Run it any time a collection config
 * or an i18n catalogue changes.
 *
 *   node scripts/verify-i18n-references.mjs
 */
import { readFileSync, readdirSync } from 'fs'
import { join } from 'path'

const en = JSON.parse(readFileSync('src/i18n/collections.en.json', 'utf8'))
const ar = JSON.parse(readFileSync('src/i18n/collections.ar.json', 'utf8'))

const problems = []
const seen = new Set()
let refs = 0

/**
 * Consume a full dotted / bracketed accessor chain starting right after
 * `labels['<slug>']`, and return the flattened catalogue key.
 *
 * Handles: `.fields.name`, `.options.severity.low`, `.fields['title']`,
 * `.descriptions['milestones.phase']`, `.tabs.propertyListing`.
 */
function readChain(src, start) {
  const segs = []
  let i = start
  while (i < src.length) {
    const dot = /^\.\s*([A-Za-z0-9_$-]+)/.exec(src.slice(i))
    if (dot) {
      segs.push(dot[1])
      i += dot[0].length
      continue
    }
    const br = /^\[\s*['"]([^'"]+)['"]\s*\]/.exec(src.slice(i))
    if (br) {
      segs.push(br[1])
      i += br[0].length
      continue
    }
    // Template-literal member — record a marker so callers can skip it.
    const tpl = /^\[\s*`([^`]*)`\s*\]/.exec(src.slice(i))
    if (tpl) {
      segs.push(tpl[1])
      i += tpl[0].length
      continue
    }
    break
  }
  // Boilerplate such as `labels['x'].labels.singular.en` reaches into the
  // resolved { en, ar } pair — drop that trailing leaf accessor. Only do this
  // for the collection-label boilerplate, otherwise `['en']` is a legitimate
  // option value (e.g. `options['preferredLanguage']['en']`).
  const isLabelBoilerplate =
    segs[0] === 'labels' && (segs[1] === 'singular' || segs[1] === 'plural')
  if (
    isLabelBoilerplate &&
    segs.length > 2 &&
    (segs[segs.length - 1] === 'en' || segs[segs.length - 1] === 'ar')
  ) {
    segs.pop()
  }
  return { segs, end: i }
}

const ROOT = /labels\[['"]([^'"]+)['"]\]/g

for (const file of readdirSync('src/collections').filter((f) => f.endsWith('.ts'))) {
  const src = readFileSync(join('src/collections', file), 'utf8')

  // 1. Direct `labels['slug']….` references.
  for (const m of src.matchAll(ROOT)) {
    const slug = m[1]
    const { segs } = readChain(src, m.index + m[0].length)
    if (!segs.length) continue
    // Skip dynamically computed members (template literals / variables) — they
    // cannot be resolved statically and are covered by the runtime check.
    if (segs.some((s) => s.includes('${'))) continue
    refs++
    const key = `collections.${slug}.${segs.join('.')}`
    if (seen.has(key)) continue
    seen.add(key)
    if (!(key in en)) problems.push(`${file}: missing key ${key}`)
    else if (!(key in ar)) problems.push(`${file}: missing Arabic value for ${key}`)
    else if (!en[key]?.trim() || !ar[key]?.trim()) {
      problems.push(`${file}: empty label value for ${key}`)
    }
  }

  // 2. Aliased form: `const L = labels['slug']` then `L.fields.x` / `L.options.y.z`.
  const alias = src.match(/const L = labels\[['"]([^'"]+)['"]\]/)
  if (alias) {
    const slug = alias[1]
    for (const m of src.matchAll(/\bL(\.[A-Za-z0-9_$-]+|\[['"][^'"]+['"]\]|\[`[^`]*`\])+/g)) {
      const { segs } = readChain(
        { length: m[0].length, slice: (a, b) => m[0].slice(a, b) },
        1,
      )
      if (!segs.length) continue
      if (segs.some((s) => s.includes('${'))) continue
      refs++
      const key = `collections.${slug}.${segs.join('.')}`
      if (seen.has(key)) continue
      seen.add(key)
      if (!(key in en)) problems.push(`${file}: missing key ${key} (from ${m[0]})`)
      else if (!(key in ar)) problems.push(`${file}: missing Arabic value for ${key}`)
    }
  }
}

console.log(`Catalogue keys (en/ar)  : ${Object.keys(en).length} / ${Object.keys(ar).length}`)
console.log(`References checked      : ${refs} (${seen.size} distinct)`)
console.log(`Problems                : ${problems.length}`)
for (const p of problems.slice(0, 40)) console.log(`  ✗ ${p}`)
console.log(problems.length === 0 ? '\nPASS — all i18n references resolve.' : '\nFAIL')
process.exit(problems.length === 0 ? 0 : 1)
