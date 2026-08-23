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
    <footer className="footer bg-base-100 text-base-content border-t border-base-200 py-16 px-6 lg:px-16 mt-20">
      <div className="max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="font-bold text-xl tracking-tight">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={company}
                className="h-9 w-auto object-contain"
              />
            ) : (
              <span className="text-primary font-extrabold">{company}</span>
            )}
          </div>
          <p className="text-sm text-base-content/70 max-w-sm leading-relaxed">
            The Sultanate of Oman&apos;s premier verified real estate portal. Connecting discerning buyers, tenants, and investors with vetted properties and licensed advisors.
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-base-200/60 rounded-full text-xs font-semibold w-fit border border-base-300">
            <span className="w-2 h-2 rounded-full bg-primary" /> Oman Regulatory Compliant
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h6 className="font-bold text-xs uppercase tracking-widest text-primary">Discover</h6>
          <Link href="/properties" className="text-sm text-base-content/80 hover:text-primary transition-colors">All Properties</Link>
          <Link href="/properties?purpose=sale" className="text-sm text-base-content/80 hover:text-primary transition-colors">For Sale</Link>
          <Link href="/properties?purpose=rent" className="text-sm text-base-content/80 hover:text-primary transition-colors">For Rent</Link>
          <Link href="/projects" className="text-sm text-base-content/80 hover:text-primary transition-colors">New Developments</Link>
        </div>

        <div className="flex flex-col gap-3">
          <h6 className="font-bold text-xs uppercase tracking-widest text-primary">Explore</h6>
          <Link href="/locations" className="text-sm text-base-content/80 hover:text-primary transition-colors">Governorates & Areas</Link>
          <Link href="/developers" className="text-sm text-base-content/80 hover:text-primary transition-colors">Master Developers</Link>
          <Link href="/agents" className="text-sm text-base-content/80 hover:text-primary transition-colors">Licensed Agents</Link>
          <Link href="/become-an-agent" className="text-sm text-base-content/80 hover:text-primary transition-colors">Partner With Us</Link>
        </div>

        <div className="flex flex-col gap-3">
          <h6 className="font-bold text-xs uppercase tracking-widest text-primary">Advisory</h6>
          {phone && (
            <a href={`tel:${phone.replace(/\s+/g, '')}`} className="text-sm text-base-content/80 hover:text-primary transition-colors font-medium">{phone}</a>
          )}
          {email && (
            <a href={`mailto:${email}`} className="text-sm text-base-content/80 hover:text-primary transition-colors">{email}</a>
          )}
          {address && <span className="text-xs text-base-content/60 leading-normal">{address}</span>}
          <Link href="/contact" className="text-sm text-base-content/80 hover:text-primary transition-colors">Muscat Headquarters</Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full border-t border-base-200 pt-8 mt-12 flex flex-wrap justify-between items-center gap-4 text-xs text-base-content/60">
        <p>
          &copy; {new Date().getFullYear()} {company}. All rights reserved. Registered in Muscat, Sultanate of Oman.
        </p>
        <div className="flex gap-6">
          <Link href="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-primary transition-colors">Terms of Service</Link>
        </div>
      </div>
    </footer>
  )
}
