import React from 'react'
import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'

export const Footer = async () => {
  const payload = await getPayload({ config: await config })
  const settings = (await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)) as any
  const company = settings?.companyName ?? 'Real Estate'
  const phone = settings?.phone
  const email = settings?.email
  const address = settings?.address

  return (
    <footer className="site-footer" style={{ background: 'var(--surface)', borderTop: '1px solid var(--border-color)', marginTop: '4rem' }}>
      <div className="container site-footer-grid" style={{ padding: '3.5rem 1.5rem 2.5rem' }}>
        <div>
          <p className="brand" style={{ fontSize: '1.4rem', marginBottom: '0.75rem' }}>
            RealEstate<span>.om</span>
          </p>
          <p className="muted" style={{ fontSize: '0.92rem', lineHeight: 1.6, maxWidth: '32ch' }}>
            The Sultanate of Oman&apos;s premier verified real estate portal. Connecting discerning buyers and tenants with vetted properties and licensed advisors.
          </p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', padding: '0.4rem 0.75rem', background: 'var(--surface-2)', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600 }}>
            <span>🏛️</span> Oman Real Estate Regulatory Standard
          </div>
        </div>

        <div>
          <h4>Discover Properties</h4>
          <ul className="footer-links">
            <li>
              <Link href="/properties">All Properties</Link>
            </li>
            <li>
              <Link href="/properties?purpose=sale">Villas & Apartments for Sale</Link>
            </li>
            <li>
              <Link href="/properties?purpose=rent">Luxury Rentals</Link>
            </li>
            <li>
              <Link href="/projects">New Developments & Off-plan</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4>Explore Oman</h4>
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
          <h4>Advisory & Support</h4>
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
            {address && <li className="muted">{address}</li>}
            <li>
              <Link href="/contact">Muscat Headquarters</Link>
            </li>
          </ul>
        </div>
      </div>
      
      <div className="container footer-bottom" style={{ borderTop: '1px solid var(--border-color)', padding: '1.5rem 1.5rem 2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
          &copy; {new Date().getFullYear()} {company}. All rights reserved. Registered in Muscat, Sultanate of Oman.
        </p>
        <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.85rem' }}>
          <Link href="/privacy" className="muted">Privacy Policy</Link>
          <Link href="/terms" className="muted">Terms of Service</Link>
        </div>
      </div>
    </footer>
  )
}