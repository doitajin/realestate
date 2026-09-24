import { readFileSync } from 'node:fs'

/**
 * Live URL verification for localized slugs. **HTTP only — no Payload.**
 *
 * Run `scripts/dump-slugs.ts` first to produce the slug manifest; this reads it
 * and checks the running server. Keeping the DB out of this process matters:
 * booting a second Payload instance here put two DB pools in contention and the
 * server answered its not-found page for URLs that were perfectly fine (see the
 * note in `dump-slugs.ts`).
 *
 * ── Why it asserts on `<title>` and not the status code ────────────────────
 * This app renders its not-found page with HTTP **200** (see
 * `09-known-gaps.md` §14), so `curl -o /dev/null -w '%{http_code}'` reports 200
 * for a garbage slug exactly as it does for a real page. An earlier check
 * claimed "68/68 URLs 200" on that basis, which proved nothing. The only honest
 * signal is what the page actually rendered.
 *
 * Checks:
 *   1. every canonical slug renders its own title in its own locale
 *   2. a synthetic unknown slug is a miss in both locales — the control, which
 *      proves check 1 is not just "everything renders something"
 *
 * Usage: npx tsx scripts/verify-slug-urls-live.ts [baseUrl] [manifest]
 */

const BASE = process.argv[2] ?? 'http://localhost:4000'
const MANIFEST = process.argv[3] ?? '.workbuddy-ai/tmp/slugs.json'

type Entry = { id: string; slug: string; label: string }
type Scope = {
  slug: string
  route: string
  titleField: string
  notFound: string
  locales: Record<string, Entry[]>
}

function extractTitle(html: string): string {
  const raw = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ''
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function extractCanonical(html: string): string {
  const raw = html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1] ?? ''
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

async function getTitle(
  path: string,
): Promise<{ status: number; title: string; canonical: string }> {
  const res = await fetch(`${BASE}${path}`, { redirect: 'manual' })
  const html = res.status >= 300 && res.status < 400 ? '' : await res.text()
  return { status: res.status, title: extractTitle(html), canonical: extractCanonical(html) }
}

async function main() {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as Record<string, Scope>
  const scopes = Object.values(manifest)
  const failures: string[] = []
  let checked = 0

  console.log(`Verifying ${scopes.length} collection(s) against ${BASE}\n`)

  for (const scope of scopes) {
    const { slug, route, notFound, locales } = scope
    const en = locales.en ?? []
    const ar = locales.ar ?? []
    console.log(`=== ${slug} — en ${en.length} slug(s), ar ${ar.length} slug(s) ===`)

    for (const locale of ['en', 'ar'] as const) {
      for (const doc of locales[locale] ?? []) {
        const path = `/${locale}/${route}/${encodeURIComponent(doc.slug)}`
        const { status, title } = await getTitle(path)
        checked++

        if (title.includes(notFound)) {
          failures.push(`${path} → rendered "${notFound}" (expected a real page)`)
          console.log(`  ✗ ${path}\n      title="${title}"`)
          continue
        }
        if (doc.label && !title.includes(doc.label)) {
          failures.push(`${path} → title "${title}" does not contain "${doc.label}"`)
          console.log(`  ✗ ${path}\n      title="${title}"\n      want  "${doc.label}"`)
          continue
        }
        console.log(`  ✓ ${path} [${status}] ${title}`)
      }
    }
  }

  // ── Cross-locale: the other language's slug must not 404 ─────────────────
  // `LocaleSwitcher` swaps the locale prefix and keeps the path, so switching
  // language on a detail page asks for the *other* locale's slug under this one.
  // Both directions matter: `en` → `ar` was handled first, and `ar` → `en` was
  // not (the resolver used to bail out whenever the requested locale was the
  // fallback), which made every language switch on a detail page a dead end.
  console.log('\n=== cross-locale slugs must resolve, not 404 ===')
  for (const scope of scopes) {
    const byId = new Map<string, Partial<Record<'en' | 'ar', Entry>>>()
    for (const locale of ['en', 'ar'] as const) {
      for (const doc of scope.locales[locale] ?? []) {
        byId.set(doc.id, { ...(byId.get(doc.id) ?? {}), [locale]: doc })
      }
    }

    for (const [id, pair] of byId) {
      if (!pair.en || !pair.ar) continue
      for (const [requested, foreign] of [
        ['en', pair.ar] as const,
        ['ar', pair.en] as const,
      ]) {
        const path = `/${requested}/${scope.route}/${encodeURIComponent(foreign.slug)}`
        const { title, canonical } = await getTitle(path)
        checked++

        if (title.includes(scope.notFound)) {
          failures.push(`CROSS ${path} → 404'd; should redirect to this locale's slug`)
          console.log(`  ✗ ${path} → "${title}"`)
          continue
        }
        // The canonical must point at THIS locale's own slug, or the redirect
        // target and the canonical disagree and the page looks like a duplicate.
        const own = pair[requested]!
        if (canonical && !canonical.includes(own.slug)) {
          failures.push(`CROSS ${path} → canonical "${canonical}" does not use this locale's slug`)
          console.log(`  ✗ ${path} → canonical=${canonical}`)
          continue
        }
        console.log(`  ✓ ${path} → ${title}`)
      }
    }
  }

  // ── Control ──────────────────────────────────────────────────────────────
  // Without this, "every URL renders something" would pass even if the router
  // served the homepage for anything.
  const ghost = `zzz-no-such-slug-${Date.now()}`
  console.log('\n=== control: unknown slug must miss in both locales ===')
  for (const scope of scopes) {
    for (const locale of ['en', 'ar']) {
      const path = `/${locale}/${scope.route}/${ghost}`
      const { title } = await getTitle(path)
      checked++
      if (!title.includes(scope.notFound)) {
        failures.push(`CONTROL ${path} → expected "${scope.notFound}", got "${title}"`)
        console.log(`  ✗ CONTROL ${path} → title="${title}"`)
      } else {
        console.log(`  ✓ CONTROL ${path} → correctly not-found`)
      }
    }
  }

  console.log(`\n${checked} URL(s) checked.`)
  if (failures.length) {
    console.log(`\nFAIL — ${failures.length} problem(s):`)
    for (const f of failures) console.log(`  - ${f}`)
    process.exit(1)
  }
  console.log('\nPASS — every canonical slug renders its own page in its own locale.')
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
