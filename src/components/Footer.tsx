import React from 'react'
import Link from 'next/link'
import { getSiteBrand, getSiteSettings } from '@/lib/siteSettings'
import { BrandLogo } from '@/components/BrandLogo'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

export const Footer = async () => {
  const [{ companyName, logoUrl, logoLightUrl, logoDarkUrl }, settings, locale, tFooter, tNav] = await Promise.all([
    getSiteBrand(),
    getSiteSettings(),
    getLocale(),
    getTranslations('footer'),
    getTranslations('nav'),
  ])

  const company = companyName ?? 'Real Estate'
  const phone = (settings as any)?.phone
  const email = (settings as any)?.email
  const address = (settings as any)?.address

  const localize = (path: string) => getLocalizedPath(locale, path)

  return (
    <footer className="bg-base-100 text-base-content border-t border-base-200">
      <div className="mx-auto w-full px-4 py-16 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="font-display text-xl font-bold tracking-tight">
              {logoUrl || logoLightUrl || logoDarkUrl ? (
                <BrandLogo
                  light={logoLightUrl}
                  dark={logoDarkUrl}
                  fallback={logoUrl}
                  alt={company}
                  width={144}
                  height={36}
                  className="h-9 w-auto object-contain"
                />
              ) : (
                <span className="text-primary font-extrabold">{company}</span>
              )}
            </div>
            <p className="max-w-sm text-sm text-base-content/70 leading-relaxed">
              {tFooter('tagline')}
            </p>
            <span className="badge badge-soft badge-primary w-fit gap-2">
              <span className="size-2 bg-primary" /> {tFooter('compliance')}
            </span>
          </div>

          <nav className="flex flex-col gap-2">
            <h6 className="footer-title">{tFooter('discover')}</h6>
            <Link href={localize('/properties')} className="link link-hover">
              {tFooter('allProperties')}
            </Link>
            <Link href={localize('/properties?purpose=sale')} className="link link-hover">
              {tFooter('forSale')}
            </Link>
            <Link href={localize('/properties?purpose=rent')} className="link link-hover">
              {tFooter('forRent')}
            </Link>
            <Link href={localize('/projects')} className="link link-hover">
              {tFooter('newDevelopments')}
            </Link>
          </nav>

          <nav className="flex flex-col gap-2">
            <h6 className="footer-title">{tFooter('explore')}</h6>
            <Link href={localize('/locations')} className="link link-hover">
              {tFooter('areas')}
            </Link>
            <Link href={localize('/developers')} className="link link-hover">
              {tFooter('developers')}
            </Link>
            <Link href={localize('/agents')} className="link link-hover">
              {tFooter('agents')}
            </Link>
            <Link href={localize('/become-an-agent')} className="link link-hover">
              {tFooter('partner')}
            </Link>
          </nav>

          <nav className="flex flex-col gap-2">
            <h6 className="footer-title">{tFooter('advisory')}</h6>
            {phone && (
              <a href={`tel:${phone.replace(/\s+/g, '')}`} className="link link-hover font-medium">
                {phone}
              </a>
            )}
            {email && (
              <a href={`mailto:${email}`} className="link link-hover">
                {email}
              </a>
            )}
            {address && <span className="text-xs text-base-content/60 leading-normal">{address}</span>}
            <Link href={localize('/contact')} className="link link-hover">
              {tFooter('headquarters')}
            </Link>
            <Link href={localize('/')} className="link link-hover text-base-content/70 mt-2">
              {tNav('favorites')}
            </Link>
          </nav>
        </div>

        <div className="border-t border-base-200 pt-8 mt-12 flex flex-wrap justify-between items-center gap-4 text-xs text-base-content/60">
          <p>
            &copy; {new Date().getFullYear()} {company}. {tFooter('rights')}
          </p>
          <div className="flex gap-6">
            <Link href={localize('/privacy')} className="link link-hover">
              {tFooter('privacy')}
            </Link>
            <Link href={localize('/terms')} className="link link-hover">
              {tFooter('terms')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}