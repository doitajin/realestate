/**
 * i18n extraction codemod.
 *
 * Walks `src/collections/*.ts` and replaces every inline bilingual literal
 *   { en: 'Some label', ar: 'بعض التسمية' }
 * with a reference into the central i18n tree:
 *   labels['<slug>'].<bucket>[...]
 *
 * Buckets, inferred from the syntactic position of the literal:
 *   .tabs.<tabKey>                 — `label:` of a tab inside `tabs: [...]`
 *   .fields.<field>                — `label:` of a field
 *   .descriptions.<field>          — `description:` under a field's `admin`
 *   .options.<field>.<optionValue> — `label:` of a select option
 *
 * Keys are stable and semantic (derived from the owning field / option value),
 * never positional. Emits the collected strings to
 * `scripts/.i18n-extracted.{en,ar}.json` for merging into `src/i18n`.
 *
 *   node scripts/extract-i18n-labels.mjs [--write]
 *
 * Without `--write` the script only reports what it would change.
 */
import { readdirSync, readFileSync, writeFileSync } from 'fs'
import { join, basename } from 'path'

const DIR = 'src/collections'
const WRITE = process.argv.includes('--write')

// A bilingual literal: `{ en: '…', ar: '…' }`. Both single- and double-quoted
// TS string literals are accepted (double quotes appear where the text itself
// contains an apostrophe, e.g. "Maid's / Helper Rooms"). Tolerates newlines and
// a trailing comma.
const LITERAL =
  /\{\s*en:\s*(['"])((?:\\.|(?!\1)[^\\])*)\1\s*,\s*ar:\s*(['"])((?:\\.|(?!\3)[^\\])*)\3\s*,?\s*\}/gs

/** Unescape a TS string literal body (quotes and backslashes only). */
const unescape = (s) => s.replace(/\\(['"\\])/g, '$1')

/** Slugify a free-text English label into a camelCase key segment. */
function keyFrom(value, fallback) {
  const cleaned = value
    // Drop parenthetical asides — they make keys unwieldy and unstable.
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^A-Za-z0-9\u0600-\u06FF ]+/g, ' ')
    .trim()
  if (!cleaned) return fallback
  const words = cleaned.split(/\s+/)
  const camel =
    words[0].toLowerCase() +
    words
      .slice(1)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join('')
  return camel.slice(0, 40) || fallback
}

/**
 * Build a map from byte offset → owning field path, by parsing the file's
 * structural tokens once.
 *
 * We track a stack of "field frames". A frame opens when we see `{` and is
 * named once a `name: '<x>'` key appears within it. Frames are also opened by
 * array brackets; a frame whose owning field is `type: 'array'` (or that sits
 * directly inside a `fields: [` array) contributes its parent's name to nested
 * paths. Every offset inside a frame inherits that frame's path, so a literal
 * gets the innermost enclosing field name chain.
 */
function buildPathIndex(src) {
  const index = new Map() // offset → dotted path (or '' at root)

  // Frames: { start, name, isArray, parent }
  const stack = []
  const root = { start: 0, name: null, isArray: true, parent: null }

  const pathOf = (frame) => {
    const parts = []
    for (let f = frame; f; f = f.parent) {
      if (f.name) parts.unshift(f.name)
    }
    return parts.join('.')
  }

  let pendingKey = null // last bare identifier key seen, e.g. 'name' | 'fields'
  let i = 0
  while (i < src.length) {
    const c = src[i]

    if (c === "'" || c === '"') {
      // Skip over a string literal (handles escapes).
      const quote = c
      let j = i + 1
      while (j < src.length) {
        if (src[j] === '\\') j += 2
        else if (src[j] === quote) break
        else j++
      }
      // If this string is the value of `name:`, it titles the current frame.
      if (pendingKey === 'name' && stack.length) {
        stack[stack.length - 1].name = src.slice(i + 1, j).replace(/\\(['"\\])/g, '$1')
        stack[stack.length - 1].nameEnd = j
      }
      pendingKey = null
      i = j + 1
      continue
    }

    if (c === '{' || c === '[') {
      // An array literal directly after `fields:` is structural, not a field.
      const isArray = c === '['
      const parent = stack.length ? stack[stack.length - 1] : root
      const frame = {
        start: i,
        name: null,
        isArray,
        parent,
        afterFieldsKey: pendingKey === 'fields',
      }
      stack.push(frame)
      pendingKey = null
      index.set(i, pathOf(parent))
      i++
      continue
    }

    if (c === '}' || c === ']') {
      stack.pop()
      pendingKey = null
      i++
      continue
    }

    // Track bare keys: `identifier:` outside of a string.
    const rest = src.slice(i)
    const keyMatch = /^([A-Za-z_$][\w$]*)\s*:/.exec(rest)
    if (keyMatch) {
      pendingKey = keyMatch[1]
      i += keyMatch[0].length
      continue
    }

    if (stack.length) index.set(i, pathOf(stack[stack.length - 1]))
    i++
  }

  return index
}

/**
 * Resolve the owning field path at a given offset using the prebuilt index.
 * Walks the index backwards to the nearest recorded offset.
 */
function ownerPathAt(index, offset) {
  let best = null
  for (const [off, path] of index) {
    if (off <= offset && (!best || off > best[0])) best = [off, path]
  }
  return best?.[1] || ''
}

/** Detect the option `value` that follows a literal (used for option labels). */
function trailingValue(src, end) {
  const m = /^\s*,\s*value:\s*'([^']+)'/.exec(src.slice(end))
  return m?.[1] ?? null
}

/**
 * Is this literal the `label:` of a tab entry?
 *
 * A tab is shaped as
 *   { label: <literal>, [admin: { … }], fields: [ … ] }
 * so the literal must sit right after `label:` and the next key *at the same
 * nesting depth* inside the same object must be `fields` (an intervening
 * `admin: { … }` block is tolerated). Option labels — `{ label: <literal>,
 * value: 'x' }` — fail this test because their sibling key is `value`.
 */
function isTabLabel(src, offset, end) {
  const before = src.slice(Math.max(0, offset - 24), offset)
  if (!/[{,]\s*label:\s*$/.test(before)) return false

  // Walk forward from the end of the literal, tracking depth, and report the
  // first key encountered at depth 0 relative to the enclosing object.
  let depth = 0
  let i = end
  const limit = Math.min(src.length, end + 600)
  for (; i < limit; i++) {
    const c = src[i]
    if (c === '{' || c === '[') depth++
    else if (c === '}' || c === ']') {
      if (depth === 0) return false // object closed before any sibling key
      depth--
    } else if (depth === 0 && c === ',') {
      const rest = src.slice(i + 1, limit)
      if (/^\s*fields:\s*\[/.test(rest)) return true
      if (/^\s*value:\s*'/.test(rest)) return false
      if (/^\s*name:\s*'/.test(rest)) return false
    }
  }
  return false
}

/** Is the literal directly under an `admin: { … description: … }`? */
function isDescription(src, offset) {
  return /description:\s*$/.test(src.slice(Math.max(0, offset - 40), offset))
}

/**
 * Collection-level `labels: { singular: <literal>, plural: <literal> }`.
 * Returns 'singular' | 'plural' | null based on the preceding key.
 */
function collectionLabelKind(src, offset) {
  const before = src.slice(Math.max(0, offset - 40), offset)
  const m = /[{,]\s*(singular|plural)\s*:\s*$/.exec(before)
  if (!m) return null
  // Must be inside a top-level `labels: { … }` block (before the `fields:` key).
  const head = src.slice(0, offset)
  const labelsIdx = head.lastIndexOf('labels:')
  const fieldsIdx = head.indexOf('fields:')
  if (labelsIdx === -1) return null
  if (fieldsIdx !== -1 && fieldsIdx < labelsIdx) return null
  return m[1]
}

const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.ts'))
  .sort()

const en = {}
const ar = {}
const collisions = []
let replacedTotal = 0

/** Record one extracted string under a flattened key, flagging collisions. */
function put(key, enText, arText) {
  if (key in en && (en[key] !== enText || ar[key] !== arText)) {
    collisions.push(`${key}\n    was: ${JSON.stringify(en[key])}\n    now: ${JSON.stringify(enText)}`)
    return false
  }
  en[key] = enText
  ar[key] = arText
  return true
}

const report = []

for (const file of files) {
  const path = join(DIR, file)
  let src = readFileSync(path, 'utf8')

  // Collection slug declared at the top of the file.
  const slug = src.match(/slug:\s*'([^']+)'/)?.[1]
  if (!slug) continue

  const matches = [...src.matchAll(LITERAL)]
  if (!matches.length) continue

// The path index must be built from the ORIGINAL source (offsets are stable
// while we replace from the end, so build once up front per file).
const pathIndex = buildPathIndex(src)

// Replace from the end so earlier offsets stay valid.
for (const m of matches.reverse()) {
  const full = m[0]
  const enText = unescape(m[2])
  const arText = unescape(m[4])
  const offset = m.index

  let ref
  const collLabel = collectionLabelKind(src, offset)
  if (collLabel) {
    ref = `labels['${slug}'].labels.${collLabel}`
    put(`collections.${slug}.labels.${collLabel}`, enText, arText)
  } else if (isDescription(src, offset)) {
    const field = ownerPathAt(pathIndex, offset) || keyFrom(enText, 'description')
    ref = `labels['${slug}'].descriptions['${field}']`
    put(`collections.${slug}.descriptions.${field}`, enText, arText)
  } else if (isTabLabel(src, offset, offset + full.length)) {
    const key = keyFrom(enText, `tab${offset}`)
    ref = `labels['${slug}'].tabs.${key}`
    put(`collections.${slug}.tabs.${key}`, enText, arText)
  } else {
    const value = trailingValue(src, offset + full.length)
    const field = ownerPathAt(pathIndex, offset)
    if (value && field) {
      ref = `labels['${slug}'].options['${field}']['${value}']`
      put(`collections.${slug}.options.${field}.${value}`, enText, arText)
    } else if (field) {
      ref = `labels['${slug}'].fields['${field}']`
      put(`collections.${slug}.fields.${field}`, enText, arText)
    } else {
      const key = keyFrom(enText, `label${offset}`)
      ref = `labels['${slug}'].fields['${key}']`
      put(`collections.${slug}.fields.${key}`, enText, arText)
    }
  }

  src = src.slice(0, offset) + ref + src.slice(offset + full.length)
  replacedTotal++
}

  report.push(`${file}: ${matches.length} replaced`)
  if (WRITE) writeFileSync(path, src, 'utf8')
}

writeFileSync('scripts/.i18n-extracted.en.json', JSON.stringify(en, null, 2), 'utf8')
writeFileSync('scripts/.i18n-extracted.ar.json', JSON.stringify(ar, null, 2), 'utf8')

console.log(report.join('\n'))
console.log(`\nReplaced: ${replacedTotal}`)
console.log(`Keys: en=${Object.keys(en).length} ar=${Object.keys(ar).length}`)
if (collisions.length) {
  console.log(`\nCOLLISIONS: ${collisions.length}`)
  for (const c of collisions.slice(0, 30)) console.log(`  ! ${c}`)
} else {
  console.log('Collisions: none')
}
console.log(WRITE ? 'Files written.' : 'Dry run — pass --write to apply.')
