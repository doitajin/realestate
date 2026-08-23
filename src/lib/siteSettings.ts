/**
 * Shared reader + serializer for site-settings (payload global).
 *
 * Used by both the (frontend) and (dashboard) root layouts to read the
 * backend-driven theme and turn it into a `:root { … }` CSS-variable block
 * that overrides the static daisyUI tokens in globals.css at runtime.
 *
 * This is the ONLY place that maps `theme.*` fields → CSS custom properties,
 * so a future daisyUI var-name change is a one-file fix.
 */
import { getPayload } from 'payload'
import config from '@/payload.config'
import { DEFAULT_THEME, type ThemeValues } from '@/lib/themeValidation'

export type SiteSettingsTheme = ThemeValues

/** Read site-settings globally; never throws (returns null if unavailable). */
export async function getSiteSettings(): Promise<any | null> {
  try {
    const payload = await getPayload({ config: await config })
    return await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)
  } catch {
    return null
  }
}

export interface SiteBrand {
  companyName: string
  logoUrl: string | null
  faviconUrl: string | null
}

/**
 * Read the brand fields (company name + logo + favicon media) from
 * site-settings. `depth: 1` so the `logo`/`favicon` upload relations resolve
 * to their media documents (we only need `.url`). Never throws.
 */
export async function getSiteBrand(): Promise<SiteBrand> {
  try {
    const payload = await getPayload({ config: await config })
    const settings = (await payload
      .findGlobal({ slug: 'site-settings', depth: 1 })
      .catch(() => null)) as any
    const mediaUrl = (m: any) => (m && typeof m === 'object' && m.url ? m.url : null)
    return {
      companyName: settings?.companyName ?? 'Real Estate',
      logoUrl: mediaUrlFrom(settings?.logo),
      faviconUrl: mediaUrl(settings?.favicon),
    }
  } catch {
    return { companyName: 'Real Estate', logoUrl: null, faviconUrl: null }
  }
}

function mediaUrlFrom(m: any): string | null {
  if (!m) return null
  if (typeof m === 'object') return m.url ?? null
  return null
}

/**
 * Build a `:root { --color-*: … }` string from a theme object.
 * Missing values fall back to DEFAULT_THEME (so the static CSS is the backup).
 * Font families are escaped for safe embedding in a <style> tag.
 */
export function themeToCssVars(theme: ThemeValues | null | undefined): string {
  const t = { ...DEFAULT_THEME, ...(theme ?? {}) }
  const esc = (v: string) => v.replace(/</g, '\\3c ').replace(/>/g, '\\3e ')
  // Selector specificity (0,2,0): matches the static fallback block
  // `:root:not([data-theme])` in globals.css so these runtime vars win over
  // daisyUI's default theme tokens for every `--color-*` utility class.
  // `:root:root:not([data-theme])` keeps the pseudo-class (so it only applies
  // when no explicit theme is set) while doubling the element part to clear
  // the pseudo-class's specificity contribution.
  return `:root:root:not([data-theme]){
  --color-primary:${t.primary};
  --color-primary-content:${t.primaryContent};
  --color-secondary:${t.primaryLight};
  --color-secondary-content:${t.primaryContent};
  --color-accent:${t.primary};
  --color-accent-content:${t.primaryContent};
  --color-base-100:${t.base100};
  --color-base-200:${t.base200};
  --color-base-300:${t.base300};
  --color-base-content:${t.baseContent};
  --color-success:${t.success};
  --color-warning:${t.warning};
  --color-error:${t.error};
  --color-info:${t.info};
  --radius-field:${t.radiusField};
  --radius-box:${t.radiusCard};
  --font-display:${esc(t.fontDisplay)};
  --font-body:${esc(t.fontBody)};
  --font-sans:${esc(t.fontBody)};
  /* Bridge to the bespoke token namespace consumed by styles.css so the
     CMS theme reaches every component, not only daisyUI-classed ones. */
  --primary:${t.primary};
  --primary-600:${t.primaryDark};
  --primary-700:${t.primaryDark};
  --accent:${t.primaryLight};
  --bg:${t.base200};
  --surface:${t.base100};
  --surface-2:${t.base200};
  --text:${t.baseContent};
  --border-color:${t.base300};
}`
}
