/**
 * Shared reader + serializer for site-settings (payload global).
 *
 * Used by both the (frontend) and (dashboard) root layouts to read the
 * backend-driven theme and turn it into a CSS-variable block
 * that overrides the static daisyUI tokens in globals.css at runtime.
 *
 * This is the ONLY place that maps `theme.*` fields → CSS custom properties,
 * so a future daisyUI var-name change is a one-file fix.
 */
import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getServerUrl } from '@/lib/serverUrl'
import type { Metadata } from 'next'
import { DEFAULT_THEME, DARK_THEME_DEFAULTS, type ThemeValues } from '@/lib/themeValidation'
import { SITE_LOCALES, localizePath } from '@/lib/seoPath'

export type SiteSettingsTheme = ThemeValues

/** Read site-settings globally; never throws (returns null if unavailable). */
export const getSiteSettings = cache(async (): Promise<any | null> => {
  try {
    const payload = await getPayload({ config: await config })
    return await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)
  } catch {
    return null
  }
})

/**
 * Read the CMS-driven SEO override for a static/listing page key from the
 * `pageSeo` array on the site-settings global (the "Page SEO" tab). Returns null
 * when no row matches, so callers fall back to the global SEO Settings default.
 */
export const getPageSeo = cache(async (key?: string): Promise<{
  title?: string
  description?: string
  image: string | null
} | null> => {
  if (!key) return null
  const settings = await getSiteSettings().catch(() => null)
  const row = (settings?.pageSeo as Array<Record<string, any>> | undefined)?.find(
    (r) => r?.key === key,
  )
  if (!row) return null
  return {
    title: typeof row.title === 'string' && row.title.trim() ? row.title : undefined,
    description:
      typeof row.description === 'string' && row.description.trim() ? row.description : undefined,
    image: mediaUrlFrom(row.ogImage),
  }
})

export { SITE_LOCALES, localizePath } from '@/lib/seoPath'

/** `og:locale` needs the `language_TERRITORY` form. */
const OG_LOCALES: Record<string, string> = { en: 'en_US', ar: 'ar_OM' }

export interface SiteBrand {
  companyName: string
  logoUrl: string | null
  logoLightUrl: string | null
  logoDarkUrl: string | null
  faviconUrl: string | null
  pwaIcon: { url: string; width?: number | null; height?: number | null } | null
}

export function mediaUrlFrom(m: any): string | null {
  if (!m) return null
  if (typeof m === 'object') return m.url ?? null
  return null
}

/**
 * Read the brand fields (company name + logo + favicon media) from
 * site-settings. `depth: 1` so the `logo`/`favicon` upload relations resolve
 * to their media documents (we only need `.url`). Never throws.
 */
export const getSiteBrand = cache(async (): Promise<SiteBrand> => {
  try {
    const payload = await getPayload({ config: await config })
    const settings = (await payload
      .findGlobal({ slug: 'site-settings', depth: 1 })
      .catch(() => null)) as any
    const mediaUrl = (m: any) => (m && typeof m === 'object' && m.url ? m.url : null)
    const pwa = settings?.pwaIcon
    const logo = mediaUrlFrom(settings?.logo)
    return {
      companyName: settings?.companyName ?? 'Real Estate',
      logoUrl: logo,
      logoLightUrl: mediaUrlFrom(settings?.logoLight) ?? logo,
      logoDarkUrl: mediaUrlFrom(settings?.logoDark) ?? logo,
      faviconUrl: mediaUrl(settings?.favicon),
      pwaIcon:
        pwa && typeof pwa === 'object' && pwa.url
          ? {
              url: pwa.url as string,
              width: typeof pwa.width === 'number' ? pwa.width : null,
              height: typeof pwa.height === 'number' ? pwa.height : null,
            }
          : null,
    }
  } catch {
    return { companyName: 'Real Estate', logoUrl: null, logoLightUrl: null, logoDarkUrl: null, faviconUrl: null, pwaIcon: null }
  }
})

/**
 * Build a `:root { --color-*: … }` string from a theme object.
 * Missing values fall back to DEFAULT_THEME (so the static CSS is the backup).
 * Font families are escaped for safe embedding in a <style> tag.
 *
 * Selector notes: emitted as `html:root:not([data-theme])` (specificity 0,2,1)
 * so the CMS theme beats the static light defaults in globals.css, which use
 * `:root:not([data-theme])` (0,2,0), regardless of stylesheet order. The dark
 * block uses `html:root[data-theme='dark']` (0,2,1) so CMS dark colors beat the
 * static `:root[data-theme='dark']` block (0,2,0) when dark is active.
 */
export function themeToCssVars(theme: ThemeValues | null | undefined): string {
  // Only accept non-empty strings from the DB. Site Settings stores theme keys
  // the editor never touched as NULL, and a plain `{...DEFAULT_THEME, ...theme}`
  // spread lets those NULLs overwrite the defaults — emitting invalid
  // declarations like `--color-primary: null;` which the browser then drops.
  const stored: Record<string, string> = {}
  for (const [key, value] of Object.entries(theme ?? {})) {
    if (typeof value === 'string' && value.trim() !== '') {
      stored[key] = value
    }
  }
  const t = { ...DEFAULT_THEME, ...stored }
  // accent/secondary stay coupled to the primary family unless explicitly set.
  const accent = stored.accent || t.primary
  const accentContent = stored.accentContent || t.primaryContent
  const secondary = stored.secondary || t.primaryLight
  const secondaryContent = stored.secondaryContent || t.primaryContent
  // Dark block: operator dark* values, static dark defaults as backup.
  const d = { ...DARK_THEME_DEFAULTS, ...stored }
  const esc = (v: string) => String(v).replace(/</g, '\\3c ').replace(/>/g, '\\3e ')
  return `html:root:not([data-theme]) {
  --color-primary: ${t.primary};
  --color-primary-content: ${t.primaryContent};
  --color-secondary: ${secondary};
  --color-secondary-content: ${secondaryContent};
  --color-accent: ${accent};
  --color-accent-content: ${accentContent};
  --color-neutral: ${t.neutral};
  --color-neutral-content: ${t.neutralContent};
  --color-base-100: ${t.base100};
  --color-base-200: ${t.base200};
  --color-base-300: ${t.base300};
  --color-base-content: ${t.baseContent};
  --color-success: ${t.success};
  --color-success-content: ${t.successContent};
  --color-warning: ${t.warning};
  --color-warning-content: ${t.warningContent};
  --color-error: ${t.error};
  --color-error-content: ${t.errorContent};
  --color-info: ${t.info};
  --color-info-content: ${t.infoContent};

  --font-display: ${esc(t.fontDisplay)};
  --font-body: ${esc(t.fontBody)};
  --font-sans: ${esc(t.fontBody)};
  --primary: ${t.primary};
  --primary-600: ${t.primaryDark};
  --primary-700: ${t.primaryDark};
  --accent: ${t.primaryLight};
  --bg: ${t.base200};
  --surface: ${t.base100};
  --surface-2: ${t.base200};
  --text: ${t.baseContent};
  --border-color: ${t.base300};
}
html:root[data-theme='dark'] {
  --color-primary: ${d.darkPrimary};
  --color-primary-content: ${d.darkPrimaryContent};
  --color-secondary: ${d.darkSecondary};
  --color-secondary-content: ${d.darkSecondaryContent};
  --color-accent: ${d.darkAccent};
  --color-accent-content: ${d.darkAccentContent};
  --color-neutral: ${d.darkNeutral};
  --color-neutral-content: ${d.darkNeutralContent};
  --color-base-100: ${d.darkBase100};
  --color-base-200: ${d.darkBase200};
  --color-base-300: ${d.darkBase300};
  --color-base-content: ${d.darkBaseContent};
  --color-success: ${d.darkSuccess};
  --color-success-content: ${d.darkSuccessContent};
  --color-warning: ${d.darkWarning};
  --color-warning-content: ${d.darkWarningContent};
  --color-error: ${d.darkError};
  --color-error-content: ${d.darkErrorContent};
  --color-info: ${d.darkInfo};
  --color-info-content: ${d.darkInfoContent};
}`
}

/**
 * Read the SEO Settings global. Falls back gracefully (null) so callers can
 * supply their own defaults. `depth: 1` resolves the `defaultOGImage` media
 * upload to its document (we only need `.url`). Never throws.
 */
export const getSeo = cache(async (): Promise<any | null> => {
  try {
    const payload = await getPayload({ config: await config })
    return await payload
      .findGlobal({ slug: 'seo-settings', depth: 1 })
      .catch(() => null)
  } catch {
    return null
  }
})

const mediaUrl = (m: any): string | null => {
  if (!m) return null
  if (typeof m === 'object' && m.url) return m.url as string
  return null
}

/**
 * Extract the curated SEO values for a single entity, honoring the precedence
 * `entity.meta → entity display field → null` so callers can pass the result
 * straight into `buildPageMetadata` (which then layers the site-wide SEO
 * Settings global underneath).
 *
 * Used by entity detail page `generateMetadata` (properties, projects,
 * developers, locations) so the SEO plugin's `meta.title` / `meta.description`
 * / `meta.image` — the only fields editors can curate in the Payload admin —
 * actually surface on the frontend.
 *
 * - `title`: `meta.title || entity.title || entity.name`
 * - `description`: `meta.description || entity.shortDescription || entity.description`
 * - `image`: `mediaUrl(meta.image) || mediaUrl(entity.image) || mediaUrl(entity.logo) || null`
 *
 * All values are plain strings or `null` so the build-page-metadata fallback
 * chain can kick in cleanly.
 */
export function extractEntitySeo(entity: unknown): {
  title: string | null
  description: string | null
  image: string | null
} {
  const e = entity as Record<string, any> | null | undefined
  if (!e) return { title: null, description: null, image: null }
  const meta = (e.meta ?? {}) as { title?: unknown; description?: unknown; image?: unknown }
  const metaTitle = typeof meta.title === 'string' ? meta.title.trim() : ''
  const metaDesc = typeof meta.description === 'string' ? meta.description.trim() : ''
  const displayTitle = (e.title ?? e.name) as unknown
  const displayDesc = (e.shortDescription ?? e.description) as unknown
  const title = metaTitle || (typeof displayTitle === 'string' ? displayTitle.trim() : '') || null
  const description = metaDesc || (typeof displayDesc === 'string' ? displayDesc.trim() : '') || null
  const image =
    mediaUrl(meta.image) ||
    mediaUrl(e.image) ||
    mediaUrl(e.logo) ||
    (Array.isArray(e.media) ? mediaUrl(e.media[0]) : null) ||
    null
  return { title, description, image }
}

/**
 * Merge page/entity-level SEO over the site-wide SEO Settings global.
 *
 * Rules (per the user requirement):
 *  - Use the entity's own `title` / `description` / `image` when provided.
 *  - Otherwise fall back to the `seo-settings` global defaults
 *    (defaultTitle / defaultDescription / defaultOGImage).
 *  - The global `robots` directive is always applied.
 *  - `openGraph` + `twitter` cards are emitted, and `metadataBase` keeps
 *    relative image paths absolute.
 *
 * Returns a Next.js `Metadata` object ready to be returned from
 * `generateMetadata` or a static `metadata` export.
 */
export async function buildPageMetadata(input: {
  title?: string
  description?: string
  image?: string | null
  path?: string
  key?: string
  locale?: string
} = {}): Promise<Metadata> {
  const [seo, brand, pageSeo] = await Promise.all([
    getSeo().catch(() => null),
    getSiteBrand(),
    getPageSeo(input.key),
  ])
  // Brand name precedence: SEO default title (operator-controlled marketing
  // string) → site-settings `companyName` → 'RealEstate.om'. The SEO global
  // wins so operators can override the marketing name independently of the
  // legal company name shown in the Header / Footer.
  const siteName =
    (seo?.defaultTitle as string) || brand.companyName || 'RealEstate.om'
  const fallbackTitle = siteName
  const fallbackDesc =
    (seo?.defaultDescription as string) ||
    'Buy, rent, and discover verified properties, projects, and developers across Muscat and Oman.'
  const fallbackImage = mediaUrl(seo?.defaultOGImage) || '/images/hero-villa.png'
  const robots = (seo?.robots as string) || 'index, follow'

  // Resolution precedence: explicit call arg → CMS "Page SEO" row → global SEO
  // Settings default → brand name. Lets marketing override any static/listing
  // page's title & description from the CMS without a deploy.
  const title = input.title || pageSeo?.title || fallbackTitle
  const description = input.description || pageSeo?.description || fallbackDesc
  const image = input.image || pageSeo?.image || fallbackImage

  // Canonical is locale-prefixed so it points at the real page instead of a
  // redirect. `x-default` + one entry per locale give crawlers the full
  // bilingual set (hreflang), which nothing in the app emitted before.
  const locale = input.locale || 'en'
  const canonicalPath = localizePath(input.path, locale)
  const languages = canonicalPath
    ? {
        ...Object.fromEntries(
          SITE_LOCALES.map((l) => [l, localizePath(canonicalPath, l) as string]),
        ),
        'x-default': localizePath(canonicalPath, 'en') as string,
      }
    : undefined

  const metadataBase = new URL(getServerUrl())

  return {
    // A resolved title (explicit arg OR a CMS "Page SEO" row) is returned as a
    // string so the root layout's `template` appends the site name once.
    // Previously the CMS row was resolved into `title` but discarded here, so
    // <title> kept the global default while og:title used the override.
    // Only the root layout — which sets no title at all — establishes the
    // default + template for children that set nothing.
    title:
      input.title || pageSeo?.title
        ? title
        : {
            default: fallbackTitle,
            template: `%s — ${siteName}`,
          },
    description,
    robots,
    metadataBase,
    alternates: {
      canonical: canonicalPath,
      languages,
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      siteName,
      locale: OG_LOCALES[locale] || 'en_US',
      type: 'website',
      images: [{ url: image }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  }
}
