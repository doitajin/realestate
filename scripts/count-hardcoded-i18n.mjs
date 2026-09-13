/**
 * Read-only inventory of hardcoded bilingual label literals in Payload
 * collection configs — i.e. inline `{ en: '…', ar: '…' }` objects that should
 * be sourced from `@/i18n` instead.
 *
 * Usage: node scripts/count-hardcoded-i18n.mjs [dir]
 */
import { readdirSync, readFileSync, statSync } from 'fs'
import { join } from 'path'

const ROOT = process.argv[2] ?? 'src/collections'

// Matches a TS object literal with exactly `en` then `ar` string props.
const LITERAL = /\{\s*en:\s*'((?:[^'\\]|\\.)*)'\s*,\s*ar:\s*'((?:[^'\\]|\\.)*)'\s*,?\s*\}/gs

function scan(p, rows) {
  const src = readFileSync(p, 'utf8')
  const matches = [...src.matchAll(LITERAL)]
  if (matches.length) {
    for (const m of matches) {
      const line = src.slice(0, m.index).split('\n').length
      rows.push({ file: p, line, en: m[1], ar: m[2] })
    }
  }
  return matches.length
}

const files = []
function walk(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    if (statSync(p).isDirectory()) walk(p)
    else if (p.endsWith('.ts') || p.endsWith('.tsx')) files.push(p)
  }
}
walk(ROOT)

const rows = []
let total = 0
const perFile = []
for (const f of files.sort()) {
  const before = rows.length
  scan(f, rows)
  const n = rows.length - before
  total += n
  perFile.push([f, n])
}

console.log('Hardcoded bilingual literals by file:')
for (const [f, n] of perFile.sort((a, b) => b[1] - a[1])) {
  if (n) console.log(`  ${String(n).padStart(4)}  ${f}`)
}
console.log(`\nTOTAL: ${total}`)

// Distinct strings — dedup shows the real extraction size.
const distinct = new Set(rows.map((r) => `${r.en}\u0000${r.ar}`))
console.log(`DISTINCT (en,ar) pairs: ${distinct.size}`)
