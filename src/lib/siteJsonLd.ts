/**
 * Site-wide schema.org structured data, driven by the `site-settings` global.
 *
 * Emits two blocks on every public page:
 *  - `RealEstateAgent` (an `Organization` subtype) with the operator's name,
 *    logo, contact points and social profiles — this is what makes the brand
 *    eligible for a knowledge panel and lets Google reconcile the site with the
 *    business it belongs to.
 *  - `WebSite` so the sitelinks search box / site name can be picked up.
 *
 * Anything the operator has not filled in is omitted rather than emitted as an
 * empty string, because schema.org validators flag empty values.
 */
import { getServerUrl } from '@/lib/serverUrl'

type SocialLink = { platform?: unknown; url?: unknown }

function absolute(url: string | null | undefined): string | undefined {
  if (!url) return undefined
  if (/^https?:\/\//i.test(url)) return url
  const base = getServerUrl()
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`
}

/**
 * Build the site-wide JSON-LD graph. Safe to call on every request — it only
 * reads the already-fetched settings object, never the database.
 */
export function buildSiteJsonLd(settings: unknown): Record<string, unknown> | null {
  const s = (settings ?? {}) as Record<string, any>
  const base = getServerUrl()

  const name = typeof s.companyName === 'string' ? s.companyName.trim() : ''
  if (!name) return null

  const logo = absolute(
    s.logo && typeof s.logo === 'object' ? (s.logo.url as string) : undefined,
  )
  const phone = typeof s.phone === 'string' ? s.phone.trim() : ''
  const whatsapp = typeof s.whatsapp === 'string' ? s.whatsapp.trim() : ''
  const email = typeof s.email === 'string' ? s.email.trim() : ''
  const address = typeof s.address === 'string' ? s.address.trim() : ''

  const sameAs = Array.isArray(s.socialLinks)
    ? (s.socialLinks as SocialLink[])
        .map((link) => (typeof link?.url === 'string' ? link.url.trim() : ''))
        .filter((url) => /^https?:\/\//i.test(url))
    : []

  const organization: Record<string, unknown> = {
    '@type': ['Organization', 'RealEstateAgent'],
    '@id': `${base}/#organization`,
    name,
    url: `${base}/`,
  }
  if (logo) organization.logo = logo
  if (sameAs.length) organization.sameAs = sameAs

  const contactPoints: Record<string, unknown>[] = []
  if (email) {
    contactPoints.push({
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email,
    })
  }
  if (phone || whatsapp) {
    contactPoints.push({
      '@type': 'ContactPoint',
      contactType: 'sales',
      telephone: phone || whatsapp,
      areaServed: 'OM',
      availableLanguage: ['en', 'ar'],
    })
  }
  if (contactPoints.length) organization.contactPoint = contactPoints

  if (address) {
    organization.address = {
      '@type': 'PostalAddress',
      streetAddress: address,
      addressCountry: 'OM',
    }
  }

  const website: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    url: `${base}/`,
    name,
    publisher: { '@id': `${base}/#organization` },
    inLanguage: ['en', 'ar'],
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [organization, website],
  }
}
