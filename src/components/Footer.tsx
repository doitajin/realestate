import React from 'react'
import Link from 'next/link'
import { getSiteBrand, getSiteSettings } from '@/lib/siteSettings'
import { BrandLogo } from '@/components/BrandLogo'
import { Icon } from '@/components/Icon'
import { FooterSection } from '@/components/FooterSection'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

export const Footer = async () => {
  const [{ companyName, logoUrl, logoLightUrl, logoDarkUrl }, settings, locale, tFooter, tNav, tPrivacy] = await Promise.all([
    getSiteBrand(),
    getSiteSettings(),
    getLocale(),
    getTranslations('footer'),
    getTranslations('nav'),
    getTranslations('privacy'),
  ])

  const company = companyName ?? 'Real Estate'
  const phone = (settings as any)?.phone
  const whatsapp = (settings as any)?.whatsapp
  const email = (settings as any)?.email
  const address = (settings as any)?.address
  const dpoEmail = (settings as any)?.legal?.dpoEmail
  const socials = ((settings as any)?.socialLinks ?? []).filter((s: any) => s?.url)

  const localize = (path: string) => getLocalizedPath(locale, path)
  const hasLogo = Boolean(logoUrl || logoLightUrl || logoDarkUrl)

  const discover = [
    { href: '/properties', label: tFooter('allProperties') },
    { href: '/properties?purpose=sale', label: tFooter('forSale') },
    { href: '/properties?purpose=rent', label: tFooter('forRent') },
    { href: '/projects', label: tFooter('newDevelopments') },
  ]

  const explore = [
    { href: '/locations', label: tFooter('areas') },
    { href: '/developers', label: tFooter('developers') },
    { href: '/agents', label: tFooter('agents') },
    { href: '/become-an-agent', label: tFooter('partner') },
  ]

  const telHref = phone ? `tel:${String(phone).replace(/\s+/g, '')}` : null
  const waHref = whatsapp ? `https://wa.me/${String(whatsapp).replace(/[^\d]/g, '')}` : null

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__grid">
          {/* Brand */}
          <div className="site-footer__brand">
            <Link href={localize('/')} className="site-footer__logo" aria-label={company}>
              {hasLogo ? (
                <BrandLogo
                  light={logoLightUrl}
                  dark={logoDarkUrl}
                  fallback={logoUrl}
                  alt={company}
                  width={144}
                  height={36}
                  className="w-auto object-contain"
                />
              ) : (
                <span className="site-footer__wordmark">{company}</span>
              )}
            </Link>

            <p className="site-footer__tagline">{tFooter('tagline')}</p>

            <span className="site-footer__badge">
              <span className="site-footer__badge-dot" aria-hidden="true" />
              {tFooter('compliance')}
            </span>

            {socials.length > 0 && (
              <ul className="site-footer__socials">
                {socials.map((s: any, i: number) => (
                  <li key={s.id ?? i}>
                    <a
                      href={s.url}
                      className="site-footer__social"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.platform || s.url}
                      title={s.platform || undefined}
                    >
                      <Icon name={s.icon} fallback="globe" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Discover */}
          <FooterSection title={tFooter('discover')}>
            {discover.map((l) => (
              <li key={l.href}>
                <Link href={localize(l.href)} className="site-footer__link">
                  {l.label}
                </Link>
              </li>
            ))}
          </FooterSection>

          {/* Explore */}
          <FooterSection title={tFooter('explore')}>
            {explore.map((l) => (
              <li key={l.href}>
                <Link href={localize(l.href)} className="site-footer__link">
                  {l.label}
                </Link>
              </li>
            ))}
          </FooterSection>

          {/* Contact / advisory */}
          <FooterSection title={tFooter('advisory')}>
            {telHref && (
              <li>
                <a href={telHref} className="site-footer__contact">
                  <span className="site-footer__contact-icon" aria-hidden="true">
                    <Icon name="phone" fallback="globe" />
                  </span>
                  <span className="site-footer__contact-text">{phone}</span>
                </a>
              </li>
            )}
            {waHref && (
              <li>
                <a
                  href={waHref}
                  className="site-footer__contact"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="site-footer__contact-icon" aria-hidden="true">
                    <Icon name="whatsapp" fallback="globe" />
                  </span>
                  <span className="site-footer__contact-text">{whatsapp}</span>
                </a>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`} className="site-footer__contact">
                  <span className="site-footer__contact-icon" aria-hidden="true">
                    <Icon name="envelope" fallback="globe" />
                  </span>
                  <span className="site-footer__contact-text">{email}</span>
                </a>
              </li>
            )}
            {address && (
              <li>
                <span className="site-footer__contact">
                  <span className="site-footer__contact-icon" aria-hidden="true">
                    <Icon name="location" fallback="globe" />
                  </span>
                  <span className="site-footer__contact-text">{address}</span>
                </span>
              </li>
            )}
            <li>
              <Link href={localize('/contact')} className="site-footer__link">
                {tFooter('headquarters')}
              </Link>
            </li>
            <li>
              <Link href={localize('/favorites')} className="site-footer__link">
                {tNav('favorites')}
              </Link>
            </li>
          </FooterSection>
        </div>

        {/* Bottom bar */}
        <div className="site-footer__bottom">
          <div className="site-footer__meta">
            <p>
              &copy; {new Date().getFullYear()} {company}. {tFooter('rights')}
            </p>
            {/* Oman PDPL — the DPO contact must be publicly available. */}
            {dpoEmail && (
              <p>
                {tPrivacy('dpoTitle')}:{' '}
                <a href={`mailto:${dpoEmail}`} className="site-footer__link">
                  {dpoEmail}
                </a>
              </p>
            )}
          </div>
          <nav className="site-footer__legal" aria-label="Legal">
            <Link href={localize('/privacy')} className="site-footer__link">
              {tFooter('privacy')}
            </Link>
            <Link href={localize('/terms')} className="site-footer__link">
              {tFooter('terms')}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}
