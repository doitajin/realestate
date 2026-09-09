/**
 * One-off codemod: give every `key`-based frontend page a locale-prefixed
 * canonical path so `buildPageMetadata` can emit <link rel="canonical">,
 * og:url and hreflang alternates.
 *
 * Run: node scripts/fix-seo-page-metadata.mjs
 */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const BASE = path.join(ROOT, 'src', 'app', '(frontend)', '[locale]')

const PAGES = [
  ['page.tsx', 'home', '/'],
  ['about/page.tsx', 'about', '/about'],
  ['agents/page.tsx', 'agents', '/agents'],
  ['become-an-agent/page.tsx', 'become-agent', '/become-an-agent'],
  ['contact/page.tsx', 'contact', '/contact'],
  ['developers/page.tsx', 'developers', '/developers'],
  ['favorites/page.tsx', 'favorites', '/favorites'],
  ['locations/page.tsx', 'locations', '/locations'],
  ['privacy/page.tsx', 'privacy', '/privacy'],
  ['projects/page.tsx', 'projects', '/projects'],
  ['properties/page.tsx', 'properties', '/properties'],
  ['properties/search/page.tsx', 'properties-search', '/properties/search'],
  ['terms/page.tsx', 'terms', '/terms'],
]

let changed = 0

for (const [rel, key, route] of PAGES) {
  const file = path.join(BASE, rel)
  const src = await readFile(file, 'utf8')
  const needle = new RegExp(
    `export async function generateMetadata\\(\\): Promise<Metadata> \\{\\n(\\s*)return buildPageMetadata\\(\\{ key: '${key}' \\}\\)\\n\\}`,
  )
  const match = src.match(needle)
  if (!match) {
    console.warn(`SKIP (no match): ${rel}`)
    continue
  }
  const indent = match[1]
  const replacement = [
    'export async function generateMetadata({',
    '  params,',
    '}: {',
    '  params: Promise<{ locale: string }>',
    '}): Promise<Metadata> {',
    '  const { locale } = await params',
    `${indent}return buildPageMetadata({ key: '${key}', path: '${route}', locale })`,
    '}',
  ].join('\n')
  await writeFile(file, src.replace(needle, replacement), 'utf8')
  changed += 1
  console.log(`updated: ${rel}`)
}

console.log(`\n${changed}/${PAGES.length} pages updated.`)
