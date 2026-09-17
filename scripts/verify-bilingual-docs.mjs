#!/usr/bin/env node
// Verify the bilingual HTML guides in docs/.
//
// These are single-file, self-contained, customer-facing documents that carry both
// English and Arabic in one DOM and switch with CSS. The invariant that matters:
// EVERY visible string must sit inside a `data-en` / `data-ar` pair. A string that
// escapes its pair renders in both languages at once — which is exactly the failure
// a bilingual document exists to prevent, and is not something you can spot by eye
// in a 70 KB file.
//
// `data-both` marks a string that is deliberately identical in both languages
// (technology names, versions, code identifiers). It is exempt from translation but
// still has to be declared, so "untranslated" is always a decision rather than an
// oversight.
//
// Usage: node scripts/verify-bilingual-docs.mjs [file.html ...]
//        With no arguments, every bilingual guide in docs/ is checked.
//        Passing a path is how the gate itself gets break-tested.
// Exit:  0 clean · 1 problems found

import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const docsDir = join(here, '..', 'docs')

// A guide is any HTML file in docs/ that carries language wrappers.
function discover() {
  return readdirSync(docsDir)
    .filter((f) => f.endsWith('.html'))
    .map((f) => join(docsDir, f))
    .filter((p) => readFileSync(p, 'utf8').includes('data-en'))
}

const targets = process.argv.slice(2).length
  ? process.argv.slice(2).map((p) => resolve(p))
  : discover()

if (!targets.length) {
  console.error('No bilingual guides found in docs/')
  process.exit(1)
}

const VOID = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
  // SVG primitives used self-closed in these documents
  'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'stop', 'use',
])

function check(file) {
  if (!existsSync(file)) return { file, problems: [`file not found`], notes: [] }

  const raw = readFileSync(file, 'utf8')
  const problems = []
  const notes = []

  // Strip the parts that are never customer-visible.
  let html = raw.replace(/<!--[\s\S]*?-->/g, '')
  html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '<style></style>')
  html = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '<script></script>')

  const stack = []
  let depthEn = 0
  let depthAr = 0
  let depthBoth = 0
  let countEn = 0
  let countAr = 0
  let countBoth = 0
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
        depthBoth === 0 &&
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
      if (last && last.name !== name) problems.push(`tag mismatch: </${name}> closes <${last.name}>`)
      // The language switcher labels each button in its own language on purpose:
      // "English" and "العربية" must stay identical in both modes.
      if (name === 'button') switcherDepth = Math.max(0, switcherDepth - 1)
      if (last && last.lang === 'en') depthEn = Math.max(0, depthEn - 1)
      else if (last && last.lang === 'ar') depthAr = Math.max(0, depthAr - 1)
      else if (last && last.lang === 'both') depthBoth = Math.max(0, depthBoth - 1)
      continue
    }

    if (!VOID.has(name) && !selfClosing) {
      // Wrappers may sit on any element, not only <span>: a whole <td> or <div>
      // can be declared language-neutral with data-both.
      const isEn = /\bdata-en\b/.test(token)
      const isAr = /\bdata-ar\b/.test(token)
      const isBoth = /\bdata-both\b/.test(token)
      const lang = isEn ? 'en' : isAr ? 'ar' : isBoth ? 'both' : null
      stack.push({ name, lang })
      if (lang === 'en') { depthEn += 1; countEn += 1 }
      else if (lang === 'ar') { depthAr += 1; countAr += 1 }
      else if (lang === 'both') { depthBoth += 1; countBoth += 1 }
    }

    if (name === 'button' && /id="(btn-en|btn-ar)"/.test(token)) switcherDepth += 1
  }

  if (stack.length) {
    problems.push(`unclosed tags at end of document: ${stack.map((s) => s.name).join(', ')}`)
  }

  // 1. every visible string is localized or explicitly marked language-neutral
  if (unlocalized.length) {
    problems.push(
      `${unlocalized.length} visible string(s) sit outside a data-en / data-ar pair ` +
        `and would render in both languages:`,
    )
    unlocalized.slice(0, 20).forEach((t) => problems.push(`  "${t.slice(0, 84)}"`))
    if (unlocalized.length > 20) problems.push(`  … and ${unlocalized.length - 20} more`)
  }

  // 2. the two language halves are the same size
  if (countEn !== countAr) {
    problems.push(`data-en wrappers (${countEn}) and data-ar wrappers (${countAr}) do not match`)
  } else {
    notes.push(`${countEn} translated strings at English/Arabic parity`)
  }
  if (countBoth) notes.push(`${countBoth} strings declared language-neutral with data-both`)

  // 3. anchors resolve
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))
  const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1])
  const broken = [...new Set(anchors)].filter((a) => !ids.has(a))
  if (broken.length) problems.push(`anchor(s) point at no element: ${broken.join(', ')}`)

  // 4. self-contained
  const remote = [...html.matchAll(/\b(?:src|href)="(https?:\/\/[^"]+)"/g)].map((m) => m[1])
  if (remote.length) problems.push(`loads remote resources: ${remote.join(', ')}`)
  else notes.push('no remote resources — opens offline')

  // 5. the toggles exist
  for (const id of ['btn-en', 'btn-ar', 'themeBtn', 'printBtn']) {
    if (!html.includes(`id="${id}"`)) problems.push(`missing control: #${id}`)
  }

  // 6. both languages are actually present
  const arabic = (raw.match(/[\u0600-\u06FF]/g) || []).length
  if (arabic < 500) problems.push(`suspiciously little Arabic content (${arabic} chars)`)

  return { file, problems, notes, stats: { ids: ids.size, arabic, kb: Math.round(raw.length / 1024) } }
}

let failed = 0
for (const file of targets) {
  const r = check(file)
  const label = basename(file)
  if (r.problems.length) {
    failed += 1
    console.log(`\nFAIL — ${label}`)
    r.problems.forEach((p) => console.log(`  · ${p}`))
  } else {
    console.log(`\nPASS — ${label}`)
    r.notes.forEach((n) => console.log(`  · ${n}`))
    if (r.stats) {
      console.log(`  · ${r.stats.ids} anchors, ${r.stats.arabic} Arabic characters, ${r.stats.kb} KB`)
    }
  }
}

console.log('')
if (failed) {
  console.log(`${failed} of ${targets.length} document(s) failed.`)
  process.exit(1)
}
console.log(`All ${targets.length} bilingual document(s) passed.`)
