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
    <footer className="site-footer">
      <div className="site-footer-grid">
        <div>
          <p className="brand" style={{ marginBottom: '0.5rem' }}>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={company}
                style={{ height: '1.6rem', width: 'auto', objectFit: 'contain' }}
              />
            ) : (
              <span>{company}</span>
            )}
          </p>
          <p style={{ color: '#334155', fontSize: '0.88rem', lineHeight: 1.5, maxWidth: '32ch', margin: '0 0 0.75rem' }}>
            The Sultanate of Oman&apos;s premier verified real estate portal. Connecting discerning buyers and tenants with vetted properties and licensed advisors.
          </p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.25rem 0.6rem', background: 'var(--surface-2)', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '0.75rem', color: '#0f172a', fontWeight: 600 }}>
            <span>🏛️</span> Oman Real Estate Regulatory Standard
          </div>
        </div>

        <div>
          <h4>Discover</h4>
          <ul className="footer-links">
            <li>
              <Link href="/properties">All Properties</Link>
            </li>
            <li>
              <Link href="/properties?purpose=sale">For Sale</Link>
            </li>
            <li>
              <Link href="/properties?purpose=rent">For Rent</Link>
            </li>
            <li>
              <Link href="/projects">New Developments</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4>Explore</h4>
          <ul className="footer-links">
            <li>
              <Link href="/locations">Governorates & Areas</Link>
            </li>
            <li>
              <Link href="/developers">Master Developers</Link>
            </li>
            <li>
              <Link href="/agents">Licensed Agents</Link>
            </li>
            <li>
              <Link href="/become-an-agent">Partner With Us</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4>Advisory</h4>
          <ul className="footer-links">
            {phone && (
              <li>
                <a href={`tel:${phone.replace(/\s+/g, '')}`}>Direct: {phone}</a>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`}>Support: {email}</a>
              </li>
            )}
            {address && <li style={{ color: '#475569', fontSize: '0.85rem' }}>{address}</li>}
            <li>
              <Link href="/contact">Muscat Headquarters</Link>
            </li>
          </ul>
        </div>
      </div>
      
      <div className="footer-bottom" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', maxWidth: 'var(--maxw)', margin: '1.5rem auto 0', padding: '1rem 0 0' }}>
        <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
          &copy; {new Date().getFullYear()} {company}. All rights reserved. Registered in Muscat, Sultanate of Oman.
        </p>
        <div style={{ display: 'flex', gap: '1rem', fontSize: '0.82rem' }}>
          <Link href="/privacy" style={{ color: '#64748b' }}>Privacy Policy</Link>
          <Link href="/terms" style={{ color: '#64748b' }}>Terms of Service</Link>
        </div>
      </div>
    </footer>
  )
}