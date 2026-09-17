#!/usr/bin/env node
// Verify the customer guide (docs/customer-guide.html).
//
// The guide is a bilingual single file. Its one real invariant is that EVERY piece
// of customer-visible text is wrapped in a `data-en` / `data-ar` pair — a string
// that escapes the pair shows up in both languages at once, which is exactly the
// failure a bilingual document is meant to prevent. That is not something you can
// eyeball reliably at this size, so it is checked here.
//
// Usage: node scripts/verify-customer-guide.mjs
// Exit:  0 clean · 1 problems found

import { readFileSync, existsSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
// Optional first argument lets the gate be pointed at a mutated copy, so the gate
// itself can be break-tested rather than merely trusted.
const file = process.argv[2] ? resolve(process.argv[2]) : join(here, '..', 'docs', 'customer-guide.html')

if (!existsSync(file)) {
  console.error(`Missing ${file}`)
  process.exit(1)
}

const raw = readFileSync(file, 'utf8')
const problems = []
const notes = []

// ---------- isolate the parts that are never customer-visible ----------

let html = raw.replace(/<!--[\s\S]*?-->/g, '')
html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '<style></style>')
html = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '<script></script>')

// ---------- walk the document ----------

const VOID = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
  // SVG primitives used self-closed in this document
  'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'stop', 'use',
])

const stack = []
const langStack = []
let depthEn = 0
let depthAr = 0
let countEn = 0
let countAr = 0
let insideTitle = false
let switcherDepth = 0
const unlocalized = []

const tokens = html.match(/<[^>]+>|[^<]+/g) || []

for (const token of tokens) {
  if (!token.startsWith('<')) {
    const text = token.replace(/&[a-z]+;|&#\d+;/gi, ' ').trim()
    if (
      text.length > 1 &&
      /[A-Za-z\u0600-\u06FF]/.test(text) &&
      depthEn === 0 &&
      depthAr === 0 &&
      switcherDepth === 0 &&
      !insideTitle
    ) {
      unlocalized.push(text)
    }
    continue
  }

  const closing = /^<\//.test(token)
  const selfClosing = /\/>$/.test(token)
  const nameMatch = token.match(/^<\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/)
  if (!nameMatch) continue
  const name = nameMatch[1].toLowerCase()

  if (name === 'title') insideTitle = !closing

  if (closing) {
    const last = stack.pop()
    if (last && last !== name) problems.push(`tag mismatch: </${name}> closes <${last}>`)
    // The language switcher labels each button in its own language, on purpose:
    // "English" and "العربية" must stay identical in both modes.
    if (name === 'button') switcherDepth = Math.max(0, switcherDepth - 1)
    if (name === 'span') {
      const wasLang = langStack.pop()
      if (wasLang === 'en') depthEn = Math.max(0, depthEn - 1)
      if (wasLang === 'ar') depthAr = Math.max(0, depthAr - 1)
    }
    continue
  }

  if (!VOID.has(name) && !selfClosing) stack.push(name)

  if (name === 'button' && /id="(btn-en|btn-ar)"/.test(token)) switcherDepth += 1

  if (name === 'span') {
    const isEn = /\bdata-en\b/.test(token)
    const isAr = /\bdata-ar\b/.test(token)
    if (isEn) { depthEn += 1; countEn += 1 }
    if (isAr) { depthAr += 1; countAr += 1 }
    langStack.push(isEn ? 'en' : isAr ? 'ar' : null)
  }
}

if (stack.length) problems.push(`unclosed tags at end of document: ${stack.join(', ')}`)

// ---------- 1. every visible string is localized ----------

if (unlocalized.length) {
  problems.push(
    `${unlocalized.length} visible string(s) are outside a data-en / data-ar pair ` +
      `and would render in both languages:`,
  )
  unlocalized.slice(0, 25).forEach((t) => problems.push(`      "${t.slice(0, 88)}"`))
  if (unlocalized.length > 25) problems.push(`      … and ${unlocalized.length - 25} more`)
}

// ---------- 2. the two language halves are the same size ----------

if (countEn !== countAr) {
  problems.push(`data-en wrappers (${countEn}) and data-ar wrappers (${countAr}) do not match`)
} else {
  notes.push(`${countEn} localized strings, English and Arabic at parity`)
}

// ---------- 3. anchors resolve ----------

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))
const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1])
const broken = [...new Set(anchors)].filter((a) => !ids.has(a))
if (broken.length) problems.push(`anchor(s) point at no element: ${broken.join(', ')}`)

// ---------- 4. self-contained ----------

const remote = [...html.matchAll(/\b(?:src|href)="(https?:\/\/[^"]+)"/g)].map((m) => m[1])
if (remote.length) {
  problems.push(`loads remote resources, so it is not self-contained: ${remote.join(', ')}`)
} else {
  notes.push('no remote resources — opens offline')
}

// ---------- 5. the toggles exist ----------

for (const id of ['btn-en', 'btn-ar', 'themeBtn', 'printBtn']) {
  if (!html.includes(`id="${id}"`)) problems.push(`missing control: #${id}`)
}

// ---------- 6. both languages are actually present ----------

const arabicChars = (raw.match(/[\u0600-\u06FF]/g) || []).length
if (arabicChars < 500) problems.push(`suspiciously little Arabic content (${arabicChars} chars)`)

// ---------- report ----------

notes.forEach((n) => console.log(`  ok    ${n}`))
console.log('')
if (problems.length) {
  console.log(`FAIL — ${problems.length} problem(s) in docs/customer-guide.html`)
  problems.forEach((p) => console.log(`  ${p.startsWith('      ') ? p : '· ' + p}`))
  process.exit(1)
}

console.log(`PASS — docs/customer-guide.html`)
console.log(`  ${ids.size} anchors, ${arabicChars} Arabic characters, ${Math.round(raw.length / 1024)} KB`)
