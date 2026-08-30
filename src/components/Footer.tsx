import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { getSiteBrand } from '@/lib/siteSettings'
import { getPayload } from 'payload'
import config from '@/payload.config'

export const Footer = async () => {
  const { companyName, logoUrl } = await getSiteBrand()
  const company = companyName ?? 'Real Estate'
  const payload = await getPayload({ config: await config })
  const settings = (await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)) as any
  const phone = settings?.phone
  const email = settings?.email
  const address = settings?.address

  return (
    <footer className="bg-base-100 text-base-content border-t border-base-200">
      <div className="mx-auto w-full px-4 py-16 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="font-display text-xl font-bold tracking-tight">
              {logoUrl ? (
                <Image
                  src={logoUrl}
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
              The Sultanate of Oman&apos;s premier verified real estate portal. Connecting discerning buyers, tenants, and investors with vetted properties and licensed advisors.
            </p>
            <span className="badge badge-soft badge-primary w-fit gap-2">
              <span className="size-2 bg-primary" /> Oman Regulatory Compliant
            </span>
          </div>

          <nav className="flex flex-col gap-2">
            <h6 className="footer-title">Discover</h6>
            <Link href="/properties" className="link link-hover">All Properties</Link>
            <Link href="/properties?purpose=sale" className="link link-hover">For Sale</Link>
            <Link href="/properties?purpose=rent" className="link link-hover">For Rent</Link>
            <Link href="/projects" className="link link-hover">New Developments</Link>
          </nav>

          <nav className="flex flex-col gap-2">
            <h6 className="footer-title">Explore</h6>
            <Link href="/locations" className="link link-hover">Governorates &amp; Areas</Link>
            <Link href="/developers" className="link link-hover">Developers</Link>
            <Link href="/agents" className="link link-hover">Licensed Agents</Link>
            <Link href="/become-an-agent" className="link link-hover">Partner With Us</Link>
          </nav>

          <nav className="flex flex-col gap-2">
            <h6 className="footer-title">Advisory</h6>
            {phone && (
              <a href={`tel:${phone.replace(/\s+/g, '')}`} className="link link-hover font-medium">{phone}</a>
            )}
            {email && (
              <a href={`mailto:${email}`} className="link link-hover">{email}</a>
            )}
            {address && <span className="text-xs text-base-content/60 leading-normal">{address}</span>}
            <Link href="/contact" className="link link-hover">Muscat Headquarters</Link>
          </nav>
        </div>

        <div className="border-t border-base-200 pt-8 mt-12 flex flex-wrap justify-between items-center gap-4 text-xs text-base-content/60">
          <p>
            &copy; {new Date().getFullYear()} {company}. All rights reserved. Registered in Muscat, Sultanate of Oman.
          </p>
          <div className="flex gap-6">
            <Link href="/privacy" className="link link-hover">Privacy Policy</Link>
            <Link href="/terms" className="link link-hover">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
