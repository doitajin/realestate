import React from 'react'
import Link from 'next/link'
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
    <footer className="footer bg-base-200 text-base-content p-10">
      <aside>
        <p className="font-bold text-lg">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={company}
              className="h-8 w-auto object-contain"
            />
          ) : (
            <span>{company}</span>
          )}
        </p>
        <p className="text-sm max-w-xs opacity-70">
          The Sultanate of Oman&apos;s premier verified real estate portal. Connecting discerning buyers and tenants with vetted properties and licensed advisors.
        </p>
        <div className="badge badge-soft mt-2">
          🏛️ Oman Real Estate Regulatory Standard
        </div>
      </aside>

      <nav>
        <h6 className="footer-title">Discover</h6>
        <Link href="/properties" className="link link-hover">All Properties</Link>
        <Link href="/properties?purpose=sale" className="link link-hover">For Sale</Link>
        <Link href="/properties?purpose=rent" className="link link-hover">For Rent</Link>
        <Link href="/projects" className="link link-hover">New Developments</Link>
      </nav>

      <nav>
        <h6 className="footer-title">Explore</h6>
        <Link href="/locations" className="link link-hover">Governorates & Areas</Link>
        <Link href="/developers" className="link link-hover">Master Developers</Link>
        <Link href="/agents" className="link link-hover">Licensed Agents</Link>
        <Link href="/become-an-agent" className="link link-hover">Partner With Us</Link>
      </nav>

      <nav>
        <h6 className="footer-title">Advisory</h6>
        {phone && (
          <a href={`tel:${phone.replace(/\s+/g, '')}`} className="link link-hover">Direct: {phone}</a>
        )}
        {email && (
          <a href={`mailto:${email}`} className="link link-hover">Support: {email}</a>
        )}
        {address && <span className="text-sm opacity-70">{address}</span>}
        <Link href="/contact" className="link link-hover">Muscat Headquarters</Link>
      </nav>
      
      <div className="footer-bottom border-t border-base-300 pt-6 mt-6 w-full flex flex-wrap justify-between gap-4">
        <p className="text-sm opacity-70">
          &copy; {new Date().getFullYear()} {company}. All rights reserved. Registered in Muscat, Sultanate of Oman.
        </p>
        <div className="flex gap-4 text-sm">
          <Link href="/privacy" className="link link-hover">Privacy Policy</Link>
          <Link href="/terms" className="link link-hover">Terms of Service</Link>
        </div>
      </div>
    </footer>
  )
}